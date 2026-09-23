// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {RoleIds} from "./RoleIds.sol";

/// @title FaltkedjaRoles
/// @notice Single source of truth for who may do what across every Faltkedja module.
/// One AccessControl instance is deployed once; each module registry asks it whether the
/// caller holds the role it needs. This keeps role management in one place instead of
/// repeating it per module.
contract FaltkedjaRoles is AccessControl {
    /// @notice Role identifiers exposed for the relayer, the web app and the deploy script.
    bytes32 public constant COMMUNICATOR_ROLE = RoleIds.COMMUNICATOR;
    bytes32 public constant LOGISTICS_ROLE = RoleIds.LOGISTICS;
    bytes32 public constant PROGRAMME_ROLE = RoleIds.PROGRAMME;
    bytes32 public constant PARTNER_SOCIETY_ROLE = RoleIds.PARTNER_SOCIETY;

    error ZeroAddress();

    /// @param admin The SRC admin. Receives DEFAULT_ADMIN_ROLE and is the only account that
    /// can grant or revoke the module roles.
    constructor(address admin) {
        if (admin == address(0)) revert ZeroAddress();
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
    }
}
