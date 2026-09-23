// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title RoleIds
/// @notice The five SRC roles as bytes32 identifiers, defined once so every contract and
/// test uses the same values. AccessControl stores roles as bytes32, so each role is the
/// keccak256 hash of its name.
library RoleIds {
    /// @dev SRC admin. Grants and revokes the other roles. Equals AccessControl's
    /// DEFAULT_ADMIN_ROLE, which is bytes32(0).
    bytes32 internal constant ADMIN = 0x00;

    /// @dev Crisis communication group. Signs, publishes and revokes verified messages.
    bytes32 internal constant COMMUNICATOR = keccak256("COMMUNICATOR_ROLE");

    /// @dev Logistics team. Registers supply items and hands over custody.
    bytes32 internal constant LOGISTICS = keccak256("LOGISTICS_ROLE");

    /// @dev Programme team. Opens cash distributions and registers protection notifications.
    bytes32 internal constant PROGRAMME = keccak256("PROGRAMME_ROLE");

    /// @dev Partner National Society. Records partner and recipient steps and accepts custody.
    bytes32 internal constant PARTNER_SOCIETY = keccak256("PARTNER_SOCIETY_ROLE");
}
