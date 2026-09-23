// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Test} from "forge-std/Test.sol";
import {ERC2771Forwarder} from "@openzeppelin/contracts/metatx/ERC2771Forwarder.sol";
import {FaltkedjaRoles} from "../../src/FaltkedjaRoles.sol";
import {RoleIds} from "../../src/RoleIds.sol";

/// @notice Shared setup for registry tests: deploys the roles contract and the forwarder,
/// and grants one named address per role so each test reads like the real flow.
abstract contract BaseTest is Test {
    FaltkedjaRoles internal roles;
    ERC2771Forwarder internal forwarder;

    address internal admin = makeAddr("admin");
    address internal communicator = makeAddr("communicator");
    address internal logistics = makeAddr("logistics");
    address internal programme = makeAddr("programme");
    address internal partner = makeAddr("partner");
    address internal stranger = makeAddr("stranger");

    function setUp() public virtual {
        roles = new FaltkedjaRoles(admin);
        forwarder = new ERC2771Forwarder("Faltkedja");

        vm.startPrank(admin);
        roles.grantRole(RoleIds.COMMUNICATOR, communicator);
        roles.grantRole(RoleIds.LOGISTICS, logistics);
        roles.grantRole(RoleIds.PROGRAMME, programme);
        roles.grantRole(RoleIds.PARTNER_SOCIETY, partner);
        vm.stopPrank();
    }
}
