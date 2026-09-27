// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {FaltkedjaModule} from "./FaltkedjaModule.sol";
import {RoleIds} from "./RoleIds.sol";

/// @title SupplyTrailRegistry
/// @notice Supply Trail (for the problem of supply distribution). A shared, append-only record of custody transfers for
/// supply items moving from warehouses through partners to distribution points. A transfer
/// takes two steps, hand over and accept, so both parties confirm it. Locations are
/// warehouses and distribution points, stored as hashes; individuals are never located.
contract SupplyTrailRegistry is FaltkedjaModule {
    /// @notice A registered item or batch. `descriptionHash` points to the off-chain record.
    struct Item {
        address registeredBy;
        bytes32 descriptionHash;
        uint256 quantity;
        address custodian;
        address pendingCustodian;
        uint64 registeredAt;
    }

    /// @notice One custody transfer. `acceptedAt` and `cancelledAt` stay 0 until set.
    struct Transfer {
        address from;
        address to;
        bytes32 locationHash;
        uint64 handedOverAt;
        uint64 acceptedAt;
        uint64 cancelledAt;
    }

    mapping(bytes32 itemId => Item) private _items;
    mapping(bytes32 itemId => Transfer[]) private _transfers;

    event ItemRegistered(bytes32 indexed itemId, address indexed registeredBy, bytes32 descriptionHash, uint256 quantity);
    event CustodyHandedOver(bytes32 indexed itemId, uint256 indexed index, address indexed from, address to, bytes32 locationHash);
    event CustodyAccepted(bytes32 indexed itemId, uint256 indexed index, address indexed to, uint64 acceptedAt);
    event HandOverCancelled(bytes32 indexed itemId, uint256 indexed index, address indexed from, uint64 cancelledAt);

    error ItemExists(bytes32 itemId);
    error ItemNotFound(bytes32 itemId);
    error NotCustodian(bytes32 itemId, address account);
    error NotPendingCustodian(bytes32 itemId, address account);
    error TransferPending(bytes32 itemId);
    error NoTransferPending(bytes32 itemId);
    error ReceiverNotAuthorised(address receiver);
    error EmptyHash();
    error ZeroQuantity();

    constructor(address roles_, address trustedForwarder) FaltkedjaModule(roles_, trustedForwarder) {}

    /// @notice Registers an item at the warehouse. The registering logistics account becomes
    /// the first custodian.
    function registerItem(bytes32 itemId, bytes32 descriptionHash, uint256 quantity)
        external
        onlyRole(RoleIds.LOGISTICS)
    {
        if (descriptionHash == bytes32(0)) revert EmptyHash();
        if (quantity == 0) revert ZeroQuantity();
        if (_items[itemId].registeredAt != 0) revert ItemExists(itemId);

        _items[itemId] = Item({
            registeredBy: _msgSender(),
            descriptionHash: descriptionHash,
            quantity: quantity,
            custodian: _msgSender(),
            pendingCustodian: address(0),
            registeredAt: uint64(block.timestamp)
        });
        emit ItemRegistered(itemId, _msgSender(), descriptionHash, quantity);
    }

    /// @notice The current custodian hands the item to a logistics or partner society
    /// account. Custody moves only after the receiver accepts.
    function handOver(bytes32 itemId, address to, bytes32 locationHash) external {
        Item storage item = _requireItem(itemId);
        if (item.custodian != _msgSender()) revert NotCustodian(itemId, _msgSender());
        if (item.pendingCustodian != address(0)) revert TransferPending(itemId);
        if (!ROLES.hasRole(RoleIds.LOGISTICS, to) && !ROLES.hasRole(RoleIds.PARTNER_SOCIETY, to)) {
            revert ReceiverNotAuthorised(to);
        }

        item.pendingCustodian = to;
        Transfer[] storage transfers = _transfers[itemId];
        uint256 index = transfers.length;
        transfers.push(
            Transfer({
                from: _msgSender(),
                to: to,
                locationHash: locationHash,
                handedOverAt: uint64(block.timestamp),
                acceptedAt: 0,
                cancelledAt: 0
            })
        );
        emit CustodyHandedOver(itemId, index, _msgSender(), to, locationHash);
    }

    /// @notice The receiver confirms the item arrived. Custody moves to the receiver.
    function accept(bytes32 itemId) external {
        Item storage item = _requireItem(itemId);
        if (item.pendingCustodian == address(0)) revert NoTransferPending(itemId);
        if (item.pendingCustodian != _msgSender()) revert NotPendingCustodian(itemId, _msgSender());

        Transfer storage transfer = _lastTransfer(itemId);
        transfer.acceptedAt = uint64(block.timestamp);
        item.custodian = _msgSender();
        item.pendingCustodian = address(0);
        emit CustodyAccepted(itemId, _transfers[itemId].length - 1, _msgSender(), transfer.acceptedAt);
    }

    /// @notice The custodian withdraws a hand over that was never accepted. The transfer
    /// record stays, marked cancelled, so the attempt remains visible.
    function cancelHandOver(bytes32 itemId) external {
        Item storage item = _requireItem(itemId);
        if (item.custodian != _msgSender()) revert NotCustodian(itemId, _msgSender());
        if (item.pendingCustodian == address(0)) revert NoTransferPending(itemId);

        Transfer storage transfer = _lastTransfer(itemId);
        transfer.cancelledAt = uint64(block.timestamp);
        item.pendingCustodian = address(0);
        emit HandOverCancelled(itemId, _transfers[itemId].length - 1, _msgSender(), transfer.cancelledAt);
    }

    /// @notice Item header including the current and pending custodian.
    function getItem(bytes32 itemId) external view returns (Item memory) {
        return _items[itemId];
    }

    /// @notice Full custody history of an item, oldest first.
    function getTransfers(bytes32 itemId) external view returns (Transfer[] memory) {
        return _transfers[itemId];
    }

    /// @dev Loads an item or reverts when it was never registered.
    function _requireItem(bytes32 itemId) internal view returns (Item storage item) {
        item = _items[itemId];
        if (item.registeredAt == 0) revert ItemNotFound(itemId);
    }

    /// @dev The most recent transfer, which is the pending one while a hand over is open.
    function _lastTransfer(bytes32 itemId) internal view returns (Transfer storage) {
        Transfer[] storage transfers = _transfers[itemId];
        return transfers[transfers.length - 1];
    }
}
