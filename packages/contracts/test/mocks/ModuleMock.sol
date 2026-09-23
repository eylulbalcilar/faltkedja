// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {FaltkedjaModule} from "../../src/FaltkedjaModule.sol";
import {RoleIds} from "../../src/RoleIds.sol";

/// @title ModuleMock
/// @notice Smallest possible module, used only in tests to exercise the role check and the
/// meta transaction path of FaltkedjaModule without depending on a real registry.
contract ModuleMock is FaltkedjaModule {
    /// @notice The account that last called `act`, as seen through _msgSender().
    address public lastActor;

    constructor(address roles_, address trustedForwarder) FaltkedjaModule(roles_, trustedForwarder) {}

    /// @notice Records the caller. Only communicators may call it.
    function act() external onlyRole(RoleIds.COMMUNICATOR) {
        lastActor = _msgSender();
    }
}
