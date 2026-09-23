// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Test} from "forge-std/Test.sol";
import {IAccessControl} from "@openzeppelin/contracts/access/IAccessControl.sol";
import {FaltkedjaRoles} from "../src/FaltkedjaRoles.sol";
import {RoleIds} from "../src/RoleIds.sol";

/// @notice Tests that the shared roles contract grants, revokes and gates as intended.
contract FaltkedjaRolesTest is Test {
    FaltkedjaRoles internal roles;

    address internal admin = makeAddr("admin");
    address internal communicator = makeAddr("communicator");
    address internal stranger = makeAddr("stranger");

    function setUp() public {
        roles = new FaltkedjaRoles(admin);
    }

    /// @dev The deployer passes the admin explicitly; the admin holds DEFAULT_ADMIN_ROLE.
    function test_AdminHoldsDefaultAdminRole() public view {
        assertTrue(roles.hasRole(roles.DEFAULT_ADMIN_ROLE(), admin));
        assertEq(roles.DEFAULT_ADMIN_ROLE(), RoleIds.ADMIN);
    }

    /// @dev A zero admin would leave the contract without anyone able to grant roles.
    function test_RevertWhen_AdminIsZero() public {
        vm.expectRevert(FaltkedjaRoles.ZeroAddress.selector);
        new FaltkedjaRoles(address(0));
    }

    function test_AdminGrantsAndRevokesRole() public {
        vm.prank(admin);
        roles.grantRole(RoleIds.COMMUNICATOR, communicator);
        assertTrue(roles.hasRole(RoleIds.COMMUNICATOR, communicator));

        vm.prank(admin);
        roles.revokeRole(RoleIds.COMMUNICATOR, communicator);
        assertFalse(roles.hasRole(RoleIds.COMMUNICATOR, communicator));
    }

    /// @dev Only the admin may grant. AccessControl reverts with the caller and the admin role.
    function test_RevertWhen_NonAdminGrants() public {
        vm.prank(stranger);
        vm.expectRevert(
            abi.encodeWithSelector(
                IAccessControl.AccessControlUnauthorizedAccount.selector, stranger, RoleIds.ADMIN
            )
        );
        roles.grantRole(RoleIds.COMMUNICATOR, communicator);
    }

    /// @dev The public constants must match the library so off-chain code can rely on them.
    function test_RoleConstantsMatchLibrary() public view {
        assertEq(roles.COMMUNICATOR_ROLE(), RoleIds.COMMUNICATOR);
        assertEq(roles.LOGISTICS_ROLE(), RoleIds.LOGISTICS);
        assertEq(roles.PROGRAMME_ROLE(), RoleIds.PROGRAMME);
        assertEq(roles.PARTNER_SOCIETY_ROLE(), RoleIds.PARTNER_SOCIETY);
    }

    /// @dev Four distinct module roles plus admin. A collision would merge two roles.
    function test_RoleIdsAreDistinct() public pure {
        bytes32[5] memory ids = [
            RoleIds.ADMIN,
            RoleIds.COMMUNICATOR,
            RoleIds.LOGISTICS,
            RoleIds.PROGRAMME,
            RoleIds.PARTNER_SOCIETY
        ];
        for (uint256 i = 0; i < ids.length; i++) {
            for (uint256 j = i + 1; j < ids.length; j++) {
                assertTrue(ids[i] != ids[j]);
            }
        }
    }
}
