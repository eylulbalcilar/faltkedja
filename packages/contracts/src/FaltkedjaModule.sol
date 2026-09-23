// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {ERC2771Context} from "@openzeppelin/contracts/metatx/ERC2771Context.sol";
import {IAccessControl} from "@openzeppelin/contracts/access/IAccessControl.sol";

/// @title FaltkedjaModule
/// @notice Base contract for every module registry. It gives each registry two things:
/// role checks against the shared FaltkedjaRoles contract, and meta transaction support
/// through a trusted ERC2771 forwarder so that users never pay gas.
/// @dev With ERC2771 the relayer submits the transaction, but the forwarder verifies the
/// user's signature on-chain and appends the user's address to the calldata. _msgSender()
/// then returns the user, not the relayer, so records carry the real signer.
abstract contract FaltkedjaModule is ERC2771Context {
    /// @notice The shared roles contract that every module consults.
    IAccessControl public immutable ROLES;

    error Unauthorized(bytes32 role, address account);
    error ZeroAddress();

    /// @param roles_ Address of the deployed FaltkedjaRoles contract.
    /// @param trustedForwarder Address of the ERC2771 forwarder the relayer submits through.
    constructor(address roles_, address trustedForwarder) ERC2771Context(trustedForwarder) {
        if (roles_ == address(0)) revert ZeroAddress();
        ROLES = IAccessControl(roles_);
    }

    /// @notice Restricts a function to accounts holding `role` in the shared roles contract.
    modifier onlyRole(bytes32 role) {
        _checkRole(role);
        _;
    }

    /// @dev Reverts with the role and the actual caller when the caller lacks the role.
    /// Uses _msgSender() so the check applies to the signer behind a meta transaction.
    function _checkRole(bytes32 role) internal view {
        address account = _msgSender();
        if (!ROLES.hasRole(role, account)) revert Unauthorized(role, account);
    }
}
