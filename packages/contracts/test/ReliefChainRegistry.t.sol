// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {BaseTest} from "./utils/BaseTest.sol";
import {FaltkedjaModule} from "../src/FaltkedjaModule.sol";
import {SupplyTrailRegistry} from "../src/SupplyTrailRegistry.sol";
import {RoleIds} from "../src/RoleIds.sol";

/// @notice Custody of a supply item from warehouse to partner, with two-step transfers.
contract SupplyTrailRegistryTest is BaseTest {
    SupplyTrailRegistry internal registry;

    bytes32 internal itemId = keccak256("KIT-2026-0001");
    bytes32 internal descriptionHash = keccak256("hygiene kit batch, 200 units");
    bytes32 internal warehouse = keccak256("warehouse Stockholm");
    bytes32 internal distributionPoint = keccak256("distribution point A");

    function setUp() public override {
        super.setUp();
        registry = new SupplyTrailRegistry(address(roles), address(forwarder));

        vm.prank(logistics);
        registry.registerItem(itemId, descriptionHash, 200);
    }

    function test_RegisteringMakesLogisticsFirstCustodian() public view {
        SupplyTrailRegistry.Item memory item = registry.getItem(itemId);
        assertEq(item.registeredBy, logistics);
        assertEq(item.custodian, logistics);
        assertEq(item.pendingCustodian, address(0));
        assertEq(item.quantity, 200);
    }

    function test_HandOverThenAcceptMovesCustody() public {
        vm.warp(1_000);
        vm.prank(logistics);
        registry.handOver(itemId, partner, warehouse);

        SupplyTrailRegistry.Item memory item = registry.getItem(itemId);
        assertEq(item.custodian, logistics);
        assertEq(item.pendingCustodian, partner);

        vm.warp(2_000);
        vm.prank(partner);
        registry.accept(itemId);

        item = registry.getItem(itemId);
        assertEq(item.custodian, partner);
        assertEq(item.pendingCustodian, address(0));

        SupplyTrailRegistry.Transfer[] memory transfers = registry.getTransfers(itemId);
        assertEq(transfers.length, 1);
        assertEq(transfers[0].from, logistics);
        assertEq(transfers[0].to, partner);
        assertEq(transfers[0].locationHash, warehouse);
        assertEq(transfers[0].handedOverAt, 1_000);
        assertEq(transfers[0].acceptedAt, 2_000);
        assertEq(transfers[0].cancelledAt, 0);
    }

    /// @dev Multi-party chain: logistics to partner, partner onward to a second logistics account.
    function test_ChainOfTransfersIsAppendOnly() public {
        address fieldLogistics = makeAddr("fieldLogistics");
        vm.prank(admin);
        roles.grantRole(RoleIds.LOGISTICS, fieldLogistics);

        vm.prank(logistics);
        registry.handOver(itemId, partner, warehouse);
        vm.prank(partner);
        registry.accept(itemId);

        vm.prank(partner);
        registry.handOver(itemId, fieldLogistics, distributionPoint);
        vm.prank(fieldLogistics);
        registry.accept(itemId);

        SupplyTrailRegistry.Transfer[] memory transfers = registry.getTransfers(itemId);
        assertEq(transfers.length, 2);
        assertEq(transfers[1].from, partner);
        assertEq(transfers[1].to, fieldLogistics);
        assertEq(registry.getItem(itemId).custodian, fieldLogistics);
    }

    function test_CancelHandOverKeepsRecordAndCustody() public {
        vm.prank(logistics);
        registry.handOver(itemId, partner, warehouse);

        vm.warp(3_000);
        vm.prank(logistics);
        registry.cancelHandOver(itemId);

        SupplyTrailRegistry.Item memory item = registry.getItem(itemId);
        assertEq(item.custodian, logistics);
        assertEq(item.pendingCustodian, address(0));

        SupplyTrailRegistry.Transfer[] memory transfers = registry.getTransfers(itemId);
        assertEq(transfers.length, 1);
        assertEq(transfers[0].cancelledAt, 3_000);
        assertEq(transfers[0].acceptedAt, 0);
    }

    function test_RevertWhen_RegistrantIsNotLogistics() public {
        vm.prank(partner);
        vm.expectRevert(abi.encodeWithSelector(FaltkedjaModule.Unauthorized.selector, RoleIds.LOGISTICS, partner));
        registry.registerItem(keccak256("other"), descriptionHash, 1);
    }

    function test_RevertWhen_NonCustodianHandsOver() public {
        vm.prank(partner);
        vm.expectRevert(abi.encodeWithSelector(SupplyTrailRegistry.NotCustodian.selector, itemId, partner));
        registry.handOver(itemId, partner, warehouse);
    }

    function test_RevertWhen_ReceiverHasNoRole() public {
        vm.prank(logistics);
        vm.expectRevert(abi.encodeWithSelector(SupplyTrailRegistry.ReceiverNotAuthorised.selector, stranger));
        registry.handOver(itemId, stranger, warehouse);
    }

    function test_RevertWhen_WrongAccountAccepts() public {
        vm.prank(logistics);
        registry.handOver(itemId, partner, warehouse);

        vm.prank(programme);
        vm.expectRevert(abi.encodeWithSelector(SupplyTrailRegistry.NotPendingCustodian.selector, itemId, programme));
        registry.accept(itemId);
    }

    function test_RevertWhen_SecondHandOverWhilePending() public {
        vm.startPrank(logistics);
        registry.handOver(itemId, partner, warehouse);
        vm.expectRevert(abi.encodeWithSelector(SupplyTrailRegistry.TransferPending.selector, itemId));
        registry.handOver(itemId, partner, warehouse);
        vm.stopPrank();
    }

    function test_RevertWhen_AcceptingWithNothingPending() public {
        vm.prank(partner);
        vm.expectRevert(abi.encodeWithSelector(SupplyTrailRegistry.NoTransferPending.selector, itemId));
        registry.accept(itemId);
    }
}
