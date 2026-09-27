// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {FaltkedjaModule} from "./FaltkedjaModule.sol";
import {RoleIds} from "./RoleIds.sol";

/// @title WhiteFlagRegistry
/// @notice White Flag Register (for the problem of protection of sites and personnel). Protected status and notifications for sites,
/// teams and convoys on a shared ledger that third parties can verify without trusting a
/// single intermediary. This is an entry point compatible with the Japanese Red Cross
/// White Flag Protocol, not a reimplementation: `externalRef` carries the protocol's own
/// identifier. Entity ids identify a site, team or convoy, never a person.
contract WhiteFlagRegistry is FaltkedjaModule {
    /// @notice What is being protected.
    enum EntityType {
        Site,
        Team,
        Convoy
    }

    /// @notice What the verifier reports for a notification at a given time.
    enum Status {
        NotFound,
        NotYetValid,
        Active,
        Expired,
        Withdrawn
    }

    /// @notice One protection notification. `protectionHash` points to the off-chain
    /// notification document. `validUntil` of 0 means open-ended.
    struct Notification {
        EntityType entityType;
        bytes32 entityId;
        bytes32 protectionHash;
        bytes32 externalRef;
        address registeredBy;
        uint64 validFrom;
        uint64 validUntil;
        uint64 registeredAt;
        uint64 withdrawnAt;
        address withdrawnBy;
    }

    mapping(bytes32 notificationId => Notification) private _notifications;

    event NotificationRegistered(
        bytes32 indexed notificationId,
        EntityType entityType,
        bytes32 indexed entityId,
        address indexed registeredBy,
        uint64 validFrom,
        uint64 validUntil
    );
    event NotificationWithdrawn(bytes32 indexed notificationId, address indexed withdrawnBy, uint64 withdrawnAt);

    error NotificationExists(bytes32 notificationId);
    error NotificationNotFound(bytes32 notificationId);
    error AlreadyWithdrawn(bytes32 notificationId);
    error InvalidPeriod(uint64 validFrom, uint64 validUntil);
    error EmptyHash();

    constructor(address roles_, address trustedForwarder) FaltkedjaModule(roles_, trustedForwarder) {}

    /// @notice Registers a protection notification. Programme staff call this; the id is
    /// chosen off-chain so the same notification can be referenced in other systems.
    function register(
        bytes32 notificationId,
        EntityType entityType,
        bytes32 entityId,
        bytes32 protectionHash,
        bytes32 externalRef,
        uint64 validFrom,
        uint64 validUntil
    ) external onlyRole(RoleIds.PROGRAMME) {
        if (protectionHash == bytes32(0)) revert EmptyHash();
        if (validUntil != 0 && validUntil <= validFrom) revert InvalidPeriod(validFrom, validUntil);
        if (_notifications[notificationId].registeredAt != 0) revert NotificationExists(notificationId);

        _notifications[notificationId] = Notification({
            entityType: entityType,
            entityId: entityId,
            protectionHash: protectionHash,
            externalRef: externalRef,
            registeredBy: _msgSender(),
            validFrom: validFrom,
            validUntil: validUntil,
            registeredAt: uint64(block.timestamp),
            withdrawnAt: 0,
            withdrawnBy: address(0)
        });
        emit NotificationRegistered(notificationId, entityType, entityId, _msgSender(), validFrom, validUntil);
    }

    /// @notice Withdraws a notification, for example when a site is no longer in use.
    /// Programme staff or the SRC admin may withdraw. The record stays for the history.
    function withdraw(bytes32 notificationId) external {
        address sender = _msgSender();
        if (!ROLES.hasRole(RoleIds.PROGRAMME, sender) && !ROLES.hasRole(RoleIds.ADMIN, sender)) {
            revert Unauthorized(RoleIds.PROGRAMME, sender);
        }
        Notification storage notification = _notifications[notificationId];
        if (notification.registeredAt == 0) revert NotificationNotFound(notificationId);
        if (notification.withdrawnAt != 0) revert AlreadyWithdrawn(notificationId);

        notification.withdrawnAt = uint64(block.timestamp);
        notification.withdrawnBy = sender;
        emit NotificationWithdrawn(notificationId, sender, notification.withdrawnAt);
    }

    /// @notice Public verifier entry point: status now, plus the full record.
    function verify(bytes32 notificationId) external view returns (Status status, Notification memory notification) {
        return statusAt(notificationId, uint64(block.timestamp));
    }

    /// @notice Whether the entity was under registered protection at a given moment. This
    /// answers the ToR question of proving protection "at a given time" after the fact.
    function statusAt(bytes32 notificationId, uint64 at)
        public
        view
        returns (Status status, Notification memory notification)
    {
        notification = _notifications[notificationId];
        if (notification.registeredAt == 0) return (Status.NotFound, notification);
        if (notification.withdrawnAt != 0 && notification.withdrawnAt <= at) return (Status.Withdrawn, notification);
        if (at < notification.validFrom) return (Status.NotYetValid, notification);
        if (notification.validUntil != 0 && at >= notification.validUntil) return (Status.Expired, notification);
        return (Status.Active, notification);
    }
}
