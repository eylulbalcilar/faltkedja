// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Script, console} from "forge-std/Script.sol";
import {SupplyTrailRegistry} from "../src/SupplyTrailRegistry.sol";

/// @title DeploySupplyTrail
/// @notice Deploys only the SupplyTrailRegistry against an existing deployment: the
/// forwarder and the roles contract are read from deployments/<network>.json, and the new
/// registry address is written back to the same file. Used when one registry is renamed
/// or replaced without touching the rest of the set.
contract DeploySupplyTrail is Script {
    uint256 internal constant BASE_SEPOLIA = 84532;

    function run() external {
        uint256 deployerKey = vm.envUint("DEPLOYER_PRIVATE_KEY");
        string memory path = _deploymentPath();
        string memory json = vm.readFile(path);
        address forwarder = vm.parseJsonAddress(json, ".forwarder");
        address roles = vm.parseJsonAddress(json, ".roles");

        vm.startBroadcast(deployerKey);
        SupplyTrailRegistry registry = new SupplyTrailRegistry(roles, forwarder);
        vm.stopBroadcast();

        // Rewrite the file with the new address; every other field is copied as it was.
        string memory out = "deployment";
        vm.serializeAddress(out, "admin", vm.parseJsonAddress(json, ".admin"));
        vm.serializeUint(out, "chainId", vm.parseJsonUint(json, ".chainId"));
        vm.serializeUint(out, "deploymentBlock", vm.parseJsonUint(json, ".deploymentBlock"));
        vm.serializeAddress(out, "forwarder", forwarder);
        vm.serializeAddress(out, "roles", roles);
        vm.serializeAddress(out, "messageRegistry", vm.parseJsonAddress(json, ".messageRegistry"));
        vm.serializeAddress(out, "cashTrailRegistry", vm.parseJsonAddress(json, ".cashTrailRegistry"));
        vm.serializeAddress(out, "whiteFlagRegistry", vm.parseJsonAddress(json, ".whiteFlagRegistry"));
        string memory finalJson = vm.serializeAddress(out, "supplyTrailRegistry", address(registry));
        vm.writeJson(finalJson, path);

        console.log("SupplyTrailRegistry deployed at", address(registry));
    }

    function _deploymentPath() internal view returns (string memory) {
        string memory network = block.chainid == BASE_SEPOLIA ? "base-sepolia" : "anvil";
        return string.concat("deployments/", network, ".json");
    }
}
