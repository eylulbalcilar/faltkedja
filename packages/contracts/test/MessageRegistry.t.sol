// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {BaseTest} from "./utils/BaseTest.sol";
import {FaltkedjaModule} from "../src/FaltkedjaModule.sol";
import {MessageRegistry} from "../src/MessageRegistry.sol";
import {RoleIds} from "../src/RoleIds.sol";

/// @notice Publish, verify and revoke flow of Verified Messages.
contract MessageRegistryTest is BaseTest {
    MessageRegistry internal registry;

    bytes32 internal hash = keccak256("Evacuate to the school on Storgatan. Water at the church.");

    function setUp() public override {
        super.setUp();
        registry = new MessageRegistry(address(roles), address(forwarder));
    }

    function test_UnknownHashIsNotFound() public view {
        (MessageRegistry.Status status,,,,) = registry.verify(hash);
        assertEq(uint256(status), uint256(MessageRegistry.Status.NotFound));
    }

    function test_PublishThenVerifyIsAuthentic() public {
        vm.warp(1_000);
        vm.prank(communicator);
        vm.expectEmit(true, true, false, true);
        emit MessageRegistry.MessagePublished(hash, communicator, 1_000);
        registry.publish(hash);

        (MessageRegistry.Status status, bytes32 role, address signer, uint64 publishedAt, uint64 revokedAt) =
            registry.verify(hash);
        assertEq(uint256(status), uint256(MessageRegistry.Status.Authentic));
        assertEq(role, RoleIds.COMMUNICATOR);
        assertEq(signer, communicator);
        assertEq(publishedAt, 1_000);
        assertEq(revokedAt, 0);
    }

    function test_RevokeThenVerifyIsRevoked() public {
        vm.prank(communicator);
        registry.publish(hash);

        vm.warp(2_000);
        vm.prank(communicator);
        registry.revoke(hash);

        (MessageRegistry.Status status,, address signer,, uint64 revokedAt) = registry.verify(hash);
        assertEq(uint256(status), uint256(MessageRegistry.Status.Revoked));
        assertEq(signer, communicator);
        assertEq(revokedAt, 2_000);
    }

    /// @dev A tampered message has a different hash, so it is simply not found.
    function test_TamperedMessageIsNotFound() public {
        vm.prank(communicator);
        registry.publish(hash);

        bytes32 tampered = keccak256("Evacuate to the school on Storgatan. Water at the station.");
        (MessageRegistry.Status status,,,,) = registry.verify(tampered);
        assertEq(uint256(status), uint256(MessageRegistry.Status.NotFound));
    }

    function test_RevertWhen_PublisherIsNotCommunicator() public {
        vm.prank(programme);
        vm.expectRevert(
            abi.encodeWithSelector(FaltkedjaModule.Unauthorized.selector, RoleIds.COMMUNICATOR, programme)
        );
        registry.publish(hash);
    }

    function test_RevertWhen_PublishingTwice() public {
        vm.startPrank(communicator);
        registry.publish(hash);
        vm.expectRevert(abi.encodeWithSelector(MessageRegistry.AlreadyPublished.selector, hash));
        registry.publish(hash);
        vm.stopPrank();
    }

    function test_RevertWhen_PublishingEmptyHash() public {
        vm.prank(communicator);
        vm.expectRevert(MessageRegistry.EmptyHash.selector);
        registry.publish(bytes32(0));
    }

    function test_RevertWhen_RevokingUnknownOrTwice() public {
        vm.startPrank(communicator);
        vm.expectRevert(abi.encodeWithSelector(MessageRegistry.NotPublished.selector, hash));
        registry.revoke(hash);

        registry.publish(hash);
        registry.revoke(hash);
        vm.expectRevert(abi.encodeWithSelector(MessageRegistry.AlreadyRevoked.selector, hash));
        registry.revoke(hash);
        vm.stopPrank();
    }
}
