// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {FaltkedjaModule} from "./FaltkedjaModule.sol";
import {RoleIds} from "./RoleIds.sol";

/// @title MessageRegistry
/// @notice Verified Messages (for the problem of verified crisis communication). Communicators anchor the hash of an official message
/// on-chain and can revoke it later. Anyone can verify a message by its hash without
/// contacting SRC. The message text itself never goes on-chain, only its keccak256 hash.
contract MessageRegistry is FaltkedjaModule {
    /// @notice What the public verifier reports for a hash.
    enum Status {
        NotFound,
        Authentic,
        Revoked
    }

    /// @notice On-chain proof for one message. `signer` is the communicator who published it.
    struct MessageRecord {
        address signer;
        uint64 publishedAt;
        uint64 revokedAt;
    }

    /// @dev Keyed by the message hash, which is also the public message id.
    mapping(bytes32 contentHash => MessageRecord) private _records;

    event MessagePublished(bytes32 indexed contentHash, address indexed signer, uint64 publishedAt);
    event MessageRevoked(bytes32 indexed contentHash, address indexed revokedBy, uint64 revokedAt);

    error AlreadyPublished(bytes32 contentHash);
    error NotPublished(bytes32 contentHash);
    error AlreadyRevoked(bytes32 contentHash);
    error EmptyHash();

    constructor(address roles_, address trustedForwarder) FaltkedjaModule(roles_, trustedForwarder) {}

    /// @notice Anchors a message hash. The web app computes the hash from the canonical
    /// message text so that any reader can recompute and look it up.
    function publish(bytes32 contentHash) external onlyRole(RoleIds.COMMUNICATOR) {
        if (contentHash == bytes32(0)) revert EmptyHash();
        if (_records[contentHash].publishedAt != 0) revert AlreadyPublished(contentHash);

        uint64 now_ = uint64(block.timestamp);
        _records[contentHash] = MessageRecord({signer: _msgSender(), publishedAt: now_, revokedAt: 0});
        emit MessagePublished(contentHash, _msgSender(), now_);
    }

    /// @notice Marks a published message as revoked, for example after it was spoofed or is
    /// no longer valid. The record is kept so the history stays auditable; only the status
    /// changes. Any communicator may revoke, not only the original signer, because the
    /// signer may be unavailable during a crisis.
    function revoke(bytes32 contentHash) external onlyRole(RoleIds.COMMUNICATOR) {
        MessageRecord storage record = _records[contentHash];
        if (record.publishedAt == 0) revert NotPublished(contentHash);
        if (record.revokedAt != 0) revert AlreadyRevoked(contentHash);

        record.revokedAt = uint64(block.timestamp);
        emit MessageRevoked(contentHash, _msgSender(), record.revokedAt);
    }

    /// @notice Public verifier entry point. Returns the status, the signing role, the signer
    /// and the timestamps. Costs no gas because it is a view call.
    function verify(bytes32 contentHash)
        external
        view
        returns (Status status, bytes32 role, address signer, uint64 publishedAt, uint64 revokedAt)
    {
        MessageRecord memory record = _records[contentHash];
        if (record.publishedAt == 0) {
            return (Status.NotFound, bytes32(0), address(0), 0, 0);
        }
        status = record.revokedAt == 0 ? Status.Authentic : Status.Revoked;
        return (status, RoleIds.COMMUNICATOR, record.signer, record.publishedAt, record.revokedAt);
    }
}
