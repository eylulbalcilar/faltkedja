// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {BaseTest} from "./utils/BaseTest.sol";
import {FaltkedjaModule} from "../src/FaltkedjaModule.sol";
import {CashTrailRegistry} from "../src/CashTrailRegistry.sol";
import {RoleIds} from "../src/RoleIds.sol";

/// @notice A simulated distribution from allocation to recipient, and the role gates per step.
contract CashTrailRegistryTest is BaseTest {
    CashTrailRegistry internal registry;

    bytes32 internal distributionId = keccak256("CVA-2026-001");
    bytes32 internal allocationHash = keccak256("allocation record");
    bytes32 internal fspHash = keccak256("fsp transfer record");
    bytes32 internal partnerHash = keccak256("partner receipt record");
    bytes32 internal recipientHash = keccak256("salted recipient receipt record");

    function setUp() public override {
        super.setUp();
        registry = new CashTrailRegistry(address(roles), address(forwarder));
    }

    function test_OpenDistributionRecordsAllocationStep() public {
        vm.warp(1_000);
        vm.prank(programme);
        registry.openDistribution(distributionId, allocationHash, 100_000);

        CashTrailRegistry.Distribution memory distribution = registry.getDistribution(distributionId);
        assertEq(distribution.openedBy, programme);
        assertEq(distribution.allocationHash, allocationHash);
        assertEq(distribution.openedAt, 1_000);

        CashTrailRegistry.Step[] memory steps = registry.getSteps(distributionId);
        assertEq(steps.length, 1);
        assertEq(uint256(steps[0].stepType), uint256(CashTrailRegistry.StepType.Allocation));
        assertEq(steps[0].actor, programme);
        assertEq(steps[0].amount, 100_000);
    }

    /// @dev The full chain the ToR describes: allocation, FSP, partner, recipient.
    function test_FullChainIsTraceableInOrder() public {
        vm.prank(programme);
        registry.openDistribution(distributionId, allocationHash, 100_000);

        vm.prank(programme);
        registry.recordStep(distributionId, CashTrailRegistry.StepType.FinancialServiceProvider, fspHash, 100_000);

        vm.prank(partner);
        registry.recordStep(distributionId, CashTrailRegistry.StepType.Partner, partnerHash, 100_000);

        vm.prank(partner);
        registry.recordStep(distributionId, CashTrailRegistry.StepType.Recipient, recipientHash, 2_500);

        CashTrailRegistry.Step[] memory steps = registry.getSteps(distributionId);
        assertEq(registry.stepCount(distributionId), 4);
        assertEq(uint256(steps[1].stepType), uint256(CashTrailRegistry.StepType.FinancialServiceProvider));
        assertEq(uint256(steps[2].stepType), uint256(CashTrailRegistry.StepType.Partner));
        assertEq(uint256(steps[3].stepType), uint256(CashTrailRegistry.StepType.Recipient));
        assertEq(steps[3].actor, partner);
        assertEq(steps[3].payloadHash, recipientHash);
    }

    function test_RevertWhen_OpenerIsNotProgramme() public {
        vm.prank(partner);
        vm.expectRevert(abi.encodeWithSelector(FaltkedjaModule.Unauthorized.selector, RoleIds.PROGRAMME, partner));
        registry.openDistribution(distributionId, allocationHash, 100_000);
    }

    function test_RevertWhen_OpeningTwice() public {
        vm.startPrank(programme);
        registry.openDistribution(distributionId, allocationHash, 100_000);
        vm.expectRevert(abi.encodeWithSelector(CashTrailRegistry.DistributionExists.selector, distributionId));
        registry.openDistribution(distributionId, allocationHash, 100_000);
        vm.stopPrank();
    }

    /// @dev Programme staff may not record on behalf of the partner society, and vice versa.
    function test_RevertWhen_WrongRoleRecordsStep() public {
        vm.prank(programme);
        registry.openDistribution(distributionId, allocationHash, 100_000);

        vm.prank(programme);
        vm.expectRevert(
            abi.encodeWithSelector(FaltkedjaModule.Unauthorized.selector, RoleIds.PARTNER_SOCIETY, programme)
        );
        registry.recordStep(distributionId, CashTrailRegistry.StepType.Recipient, recipientHash, 2_500);

        vm.prank(partner);
        vm.expectRevert(abi.encodeWithSelector(FaltkedjaModule.Unauthorized.selector, RoleIds.PROGRAMME, partner));
        registry.recordStep(distributionId, CashTrailRegistry.StepType.FinancialServiceProvider, fspHash, 100_000);
    }

    function test_RevertWhen_StepOnUnknownDistribution() public {
        vm.prank(partner);
        vm.expectRevert(abi.encodeWithSelector(CashTrailRegistry.DistributionNotFound.selector, distributionId));
        registry.recordStep(distributionId, CashTrailRegistry.StepType.Partner, partnerHash, 1);
    }

    function test_RevertWhen_AllocationRecordedAsStep() public {
        vm.prank(programme);
        registry.openDistribution(distributionId, allocationHash, 100_000);

        vm.prank(programme);
        vm.expectRevert(CashTrailRegistry.AllocationOnlyAtOpen.selector);
        registry.recordStep(distributionId, CashTrailRegistry.StepType.Allocation, allocationHash, 1);
    }
}
