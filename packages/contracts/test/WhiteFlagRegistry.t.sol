// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {BaseTest} from "./utils/BaseTest.sol";
import {FaltkedjaModule} from "../src/FaltkedjaModule.sol";
import {WhiteFlagRegistry} from "../src/WhiteFlagRegistry.sol";
import {RoleIds} from "../src/RoleIds.sol";

/// @notice Registering, verifying over time and withdrawing protection notifications.
contract WhiteFlagRegistryTest is BaseTest {
    WhiteFlagRegistry internal registry;

    bytes32 internal notificationId = keccak256("WF-2026-001");
    bytes32 internal siteId = keccak256("field hospital north");
    bytes32 internal protectionHash = keccak256("notification document");
    bytes32 internal externalRef = keccak256("white flag protocol reference");

    function setUp() public override {
        super.setUp();
        registry = new WhiteFlagRegistry(address(roles), address(forwarder));
    }

    function _register(uint64 validFrom, uint64 validUntil) internal {
        vm.prank(programme);
        registry.register(
            notificationId, WhiteFlagRegistry.EntityType.Site, siteId, protectionHash, externalRef, validFrom, validUntil
        );
    }

    function _status(uint64 at) internal view returns (WhiteFlagRegistry.Status status) {
        (status,) = registry.statusAt(notificationId, at);
    }

    function test_UnknownIdIsNotFound() public view {
        (WhiteFlagRegistry.Status status,) = registry.verify(notificationId);
        assertEq(uint256(status), uint256(WhiteFlagRegistry.Status.NotFound));
    }

    function test_RegisterStoresRecordAndIsActiveInPeriod() public {
        vm.warp(500);
        _register(1_000, 5_000);

        vm.warp(2_000);
        (WhiteFlagRegistry.Status status, WhiteFlagRegistry.Notification memory notification) =
            registry.verify(notificationId);
        assertEq(uint256(status), uint256(WhiteFlagRegistry.Status.Active));
        assertEq(uint256(notification.entityType), uint256(WhiteFlagRegistry.EntityType.Site));
        assertEq(notification.entityId, siteId);
        assertEq(notification.externalRef, externalRef);
        assertEq(notification.registeredBy, programme);
        assertEq(notification.registeredAt, 500);
    }

    /// @dev The same record answers "was it protected at time t" for any t.
    function test_StatusAtFollowsValidityPeriod() public {
        _register(1_000, 5_000);
        assertEq(uint256(_status(999)), uint256(WhiteFlagRegistry.Status.NotYetValid));
        assertEq(uint256(_status(1_000)), uint256(WhiteFlagRegistry.Status.Active));
        assertEq(uint256(_status(4_999)), uint256(WhiteFlagRegistry.Status.Active));
        assertEq(uint256(_status(5_000)), uint256(WhiteFlagRegistry.Status.Expired));
    }

    function test_OpenEndedNotificationStaysActive() public {
        _register(1_000, 0);
        assertEq(uint256(_status(type(uint64).max)), uint256(WhiteFlagRegistry.Status.Active));
    }

    function test_WithdrawByProgrammeOrAdmin() public {
        _register(1_000, 0);

        vm.warp(3_000);
        vm.prank(admin);
        registry.withdraw(notificationId);

        assertEq(uint256(_status(2_999)), uint256(WhiteFlagRegistry.Status.Active));
        assertEq(uint256(_status(3_000)), uint256(WhiteFlagRegistry.Status.Withdrawn));

        (, WhiteFlagRegistry.Notification memory notification) = registry.verify(notificationId);
        assertEq(notification.withdrawnBy, admin);
        assertEq(notification.withdrawnAt, 3_000);
    }

    function test_RevertWhen_RegistrantIsNotProgramme() public {
        vm.prank(logistics);
        vm.expectRevert(abi.encodeWithSelector(FaltkedjaModule.Unauthorized.selector, RoleIds.PROGRAMME, logistics));
        registry.register(
            notificationId, WhiteFlagRegistry.EntityType.Convoy, siteId, protectionHash, externalRef, 0, 0
        );
    }

    function test_RevertWhen_WithdrawerHasNoRole() public {
        _register(1_000, 0);
        vm.prank(partner);
        vm.expectRevert(abi.encodeWithSelector(FaltkedjaModule.Unauthorized.selector, RoleIds.PROGRAMME, partner));
        registry.withdraw(notificationId);
    }

    function test_RevertWhen_PeriodEndsBeforeItStarts() public {
        vm.prank(programme);
        vm.expectRevert(abi.encodeWithSelector(WhiteFlagRegistry.InvalidPeriod.selector, uint64(5_000), uint64(1_000)));
        registry.register(
            notificationId, WhiteFlagRegistry.EntityType.Team, siteId, protectionHash, externalRef, 5_000, 1_000
        );
    }

    function test_RevertWhen_RegisteringTwiceOrWithdrawingTwice() public {
        _register(1_000, 0);

        vm.prank(programme);
        vm.expectRevert(abi.encodeWithSelector(WhiteFlagRegistry.NotificationExists.selector, notificationId));
        registry.register(notificationId, WhiteFlagRegistry.EntityType.Site, siteId, protectionHash, externalRef, 0, 0);

        vm.startPrank(programme);
        registry.withdraw(notificationId);
        vm.expectRevert(abi.encodeWithSelector(WhiteFlagRegistry.AlreadyWithdrawn.selector, notificationId));
        registry.withdraw(notificationId);
        vm.stopPrank();
    }
}
