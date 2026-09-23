// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Script, console} from "forge-std/Script.sol";
import {ERC2771Forwarder} from "@openzeppelin/contracts/metatx/ERC2771Forwarder.sol";
import {FaltkedjaRoles} from "../src/FaltkedjaRoles.sol";
import {RoleIds} from "../src/RoleIds.sol";
import {MessageRegistry} from "../src/MessageRegistry.sol";
import {CashTrailRegistry} from "../src/CashTrailRegistry.sol";
import {SupplyTrailRegistry} from "../src/SupplyTrailRegistry.sol";
import {WhiteFlagRegistry} from "../src/WhiteFlagRegistry.sol";

/// @title Deploy
/// @notice Deploys the whole contract set in one run: forwarder, roles, four registries.
/// Reads the deployer key and role addresses from the environment (see .env.example) and
/// writes the resulting addresses to deployments/<network>.json so the relayer and the web
/// app can pick them up without copying by hand.
contract Deploy is Script {
    /// @notice Chain id of Base Sepolia, the only network this prototype targets.
    uint256 internal constant BASE_SEPOLIA = 84532;

    /// @notice Everything the relayer and the web app need to talk to one deployment.
    struct Deployment {
        address admin;
        address forwarder;
        address roles;
        address messageRegistry;
        address cashTrailRegistry;
        address supplyTrailRegistry;
        address whiteFlagRegistry;
    }

    function run() external {
        uint256 deployerKey = vm.envUint("DEPLOYER_PRIVATE_KEY");
        address deployer = vm.addr(deployerKey);
        address admin = vm.envAddress("ADMIN_ADDRESS");

        // Optional per-role addresses. Empty means the admin holds the role for now.
        address communicator = _envAddressOr("COMMUNICATOR_ADDRESS", admin);
        address logistics = _envAddressOr("LOGISTICS_ADDRESS", admin);
        address programme = _envAddressOr("PROGRAMME_ADDRESS", admin);
        address partnerSociety = _envAddressOr("PARTNER_SOCIETY_ADDRESS", admin);

        vm.startBroadcast(deployerKey);

        // The forwarder verifies user signatures so the relayer can pay gas on their behalf.
        ERC2771Forwarder forwarder = new ERC2771Forwarder("Faltkedja");

        // The deployer is admin during setup so it can grant roles, then hands over to the
        // real admin and steps down. If admin equals deployer, the hand over is skipped.
        FaltkedjaRoles roles = new FaltkedjaRoles(deployer);
        roles.grantRole(RoleIds.COMMUNICATOR, communicator);
        roles.grantRole(RoleIds.LOGISTICS, logistics);
        roles.grantRole(RoleIds.PROGRAMME, programme);
        roles.grantRole(RoleIds.PARTNER_SOCIETY, partnerSociety);
        if (admin != deployer) {
            roles.grantRole(RoleIds.ADMIN, admin);
            roles.renounceRole(RoleIds.ADMIN, deployer);
        }

        Deployment memory d;
        d.admin = admin;
        d.forwarder = address(forwarder);
        d.roles = address(roles);
        d.messageRegistry = address(new MessageRegistry(d.roles, d.forwarder));
        d.cashTrailRegistry = address(new CashTrailRegistry(d.roles, d.forwarder));
        d.supplyTrailRegistry = address(new SupplyTrailRegistry(d.roles, d.forwarder));
        d.whiteFlagRegistry = address(new WhiteFlagRegistry(d.roles, d.forwarder));

        vm.stopBroadcast();

        _writeDeployment(d);
    }

    /// @dev Reads an address from the environment, falling back when the variable is unset
    /// or empty. vm.envOr alone would revert on an empty string.
    function _envAddressOr(string memory name, address fallbackValue) internal view returns (address) {
        string memory raw = vm.envOr(name, string(""));
        if (bytes(raw).length == 0) return fallbackValue;
        return vm.parseAddress(raw);
    }

    /// @dev Serialises the addresses to deployments/<network>.json and logs them.
    function _writeDeployment(Deployment memory d) internal {
        string memory key = "deployment";
        vm.serializeUint(key, "chainId", block.chainid);
        vm.serializeAddress(key, "admin", d.admin);
        vm.serializeAddress(key, "forwarder", d.forwarder);
        vm.serializeAddress(key, "roles", d.roles);
        vm.serializeAddress(key, "messageRegistry", d.messageRegistry);
        vm.serializeAddress(key, "cashTrailRegistry", d.cashTrailRegistry);
        vm.serializeAddress(key, "supplyTrailRegistry", d.supplyTrailRegistry);
        string memory json = vm.serializeAddress(key, "whiteFlagRegistry", d.whiteFlagRegistry);

        string memory path = string.concat("deployments/", _networkName(), ".json");
        vm.writeJson(json, path);

        console.log("Deployment written to", path);
        console.log("forwarder          ", d.forwarder);
        console.log("roles              ", d.roles);
        console.log("messageRegistry    ", d.messageRegistry);
        console.log("cashTrailRegistry  ", d.cashTrailRegistry);
        console.log("supplyTrailRegistry", d.supplyTrailRegistry);
        console.log("whiteFlagRegistry  ", d.whiteFlagRegistry);
    }

    /// @dev File name per network so a local run never overwrites the Base Sepolia file.
    function _networkName() internal view returns (string memory) {
        if (block.chainid == BASE_SEPOLIA) return "base-sepolia";
        return string.concat("local-", vm.toString(block.chainid));
    }
}
