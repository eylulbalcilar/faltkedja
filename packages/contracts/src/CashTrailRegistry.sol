// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {FaltkedjaModule} from "./FaltkedjaModule.sol";
import {RoleIds} from "./RoleIds.sol";

/// @title CashTrailRegistry
/// @notice Cash Trail (for the problem of cash and voucher assistance). Each step of a cash distribution, from allocation through
/// the financial service provider and the partner society to the recipient, is recorded
/// as a tamper-proof, time-stamped event. Recipient identity stays off-chain: a recipient
/// step carries only the hash of the off-chain record, never a name or account.
contract CashTrailRegistry is FaltkedjaModule {
    /// @notice The four steps named in the ToR, in the order money moves.
    enum StepType {
        Allocation,
        FinancialServiceProvider,
        Partner,
        Recipient
    }

    /// @notice One recorded step. `payloadHash` points to the off-chain detail record.
    /// `amount` is in the smallest unit of the currency; the currency itself is off-chain.
    struct Step {
        StepType stepType;
        address actor;
        bytes32 payloadHash;
        uint256 amount;
        uint64 recordedAt;
    }

    /// @notice Header of a distribution. `allocationHash` points to the off-chain allocation.
    struct Distribution {
        address openedBy;
        bytes32 allocationHash;
        uint64 openedAt;
    }

    mapping(bytes32 distributionId => Distribution) private _distributions;
    mapping(bytes32 distributionId => Step[]) private _steps;

    event DistributionOpened(bytes32 indexed distributionId, address indexed openedBy, bytes32 allocationHash);
    event StepRecorded(
        bytes32 indexed distributionId,
        uint256 indexed index,
        StepType stepType,
        address indexed actor,
        bytes32 payloadHash,
        uint256 amount,
        uint64 recordedAt
    );

    error DistributionExists(bytes32 distributionId);
    error DistributionNotFound(bytes32 distributionId);
    error AllocationOnlyAtOpen();
    error EmptyHash();

    constructor(address roles_, address trustedForwarder) FaltkedjaModule(roles_, trustedForwarder) {}

    /// @notice Opens a distribution and records its allocation as step 0. Programme staff
    /// call this once per distribution with an id chosen off-chain.
    function openDistribution(bytes32 distributionId, bytes32 allocationHash, uint256 amount)
        external
        onlyRole(RoleIds.PROGRAMME)
    {
        if (allocationHash == bytes32(0)) revert EmptyHash();
        if (_distributions[distributionId].openedAt != 0) revert DistributionExists(distributionId);

        uint64 now_ = uint64(block.timestamp);
        _distributions[distributionId] =
            Distribution({openedBy: _msgSender(), allocationHash: allocationHash, openedAt: now_});
        emit DistributionOpened(distributionId, _msgSender(), allocationHash);

        _append(distributionId, StepType.Allocation, allocationHash, amount);
    }

    /// @notice Records a step after allocation. Which role may record depends on the step:
    /// programme staff record the financial service provider step, the partner society
    /// records the partner and recipient steps.
    function recordStep(bytes32 distributionId, StepType stepType, bytes32 payloadHash, uint256 amount) external {
        if (stepType == StepType.Allocation) revert AllocationOnlyAtOpen();
        if (payloadHash == bytes32(0)) revert EmptyHash();
        if (_distributions[distributionId].openedAt == 0) revert DistributionNotFound(distributionId);
        _checkRole(_roleFor(stepType));

        _append(distributionId, stepType, payloadHash, amount);
    }

    /// @notice Header of a distribution, for the web app and the public verifier.
    function getDistribution(bytes32 distributionId) external view returns (Distribution memory) {
        return _distributions[distributionId];
    }

    /// @notice Full ordered step list of a distribution.
    function getSteps(bytes32 distributionId) external view returns (Step[] memory) {
        return _steps[distributionId];
    }

    /// @notice Number of steps recorded so far.
    function stepCount(bytes32 distributionId) external view returns (uint256) {
        return _steps[distributionId].length;
    }

    /// @dev Maps each step type to the role allowed to record it.
    function _roleFor(StepType stepType) internal pure returns (bytes32) {
        if (stepType == StepType.FinancialServiceProvider) return RoleIds.PROGRAMME;
        return RoleIds.PARTNER_SOCIETY;
    }

    /// @dev Appends a step and emits the event. Steps are never edited or removed.
    function _append(bytes32 distributionId, StepType stepType, bytes32 payloadHash, uint256 amount) internal {
        uint64 now_ = uint64(block.timestamp);
        Step[] storage steps = _steps[distributionId];
        uint256 index = steps.length;
        steps.push(
            Step({stepType: stepType, actor: _msgSender(), payloadHash: payloadHash, amount: amount, recordedAt: now_})
        );
        emit StepRecorded(distributionId, index, stepType, _msgSender(), payloadHash, amount, now_);
    }
}
