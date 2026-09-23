// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Test} from "forge-std/Test.sol";
import {ERC2771Forwarder} from "@openzeppelin/contracts/metatx/ERC2771Forwarder.sol";
import {FaltkedjaRoles} from "../src/FaltkedjaRoles.sol";
import {FaltkedjaModule} from "../src/FaltkedjaModule.sol";
import {RoleIds} from "../src/RoleIds.sol";
import {ModuleMock} from "./mocks/ModuleMock.sol";

/// @notice Tests the module base: role gating on direct calls and on meta transactions
/// submitted by a relayer through the ERC2771 forwarder.
contract FaltkedjaModuleTest is Test {
    FaltkedjaRoles internal roles;
    ERC2771Forwarder internal forwarder;
    ModuleMock internal module;

    address internal admin = makeAddr("admin");
    address internal relayer = makeAddr("relayer");
    address internal stranger = makeAddr("stranger");

    // The communicator needs a private key so the test can sign forward requests.
    uint256 internal communicatorKey = 0xC0FFEE;
    address internal communicator = vm.addr(communicatorKey);

    // EIP-712 type hash used by OpenZeppelin's ERC2771Forwarder for a forward request.
    bytes32 internal constant FORWARD_REQUEST_TYPEHASH = keccak256(
        "ForwardRequest(address from,address to,uint256 value,uint256 gas,uint256 nonce,uint48 deadline,bytes data)"
    );

    function setUp() public {
        roles = new FaltkedjaRoles(admin);
        forwarder = new ERC2771Forwarder("Faltkedja");
        module = new ModuleMock(address(roles), address(forwarder));

        vm.prank(admin);
        roles.grantRole(RoleIds.COMMUNICATOR, communicator);
    }

    /// @dev A module cannot exist without a roles contract to consult.
    function test_RevertWhen_RolesIsZero() public {
        vm.expectRevert(FaltkedjaModule.ZeroAddress.selector);
        new ModuleMock(address(0), address(forwarder));
    }

    function test_DirectCallWithRoleRecordsCaller() public {
        vm.prank(communicator);
        module.act();
        assertEq(module.lastActor(), communicator);
    }

    function test_RevertWhen_DirectCallWithoutRole() public {
        vm.prank(stranger);
        vm.expectRevert(
            abi.encodeWithSelector(FaltkedjaModule.Unauthorized.selector, RoleIds.COMMUNICATOR, stranger)
        );
        module.act();
    }

    /// @dev The relayer pays gas, but the record must show the communicator who signed.
    function test_MetaTxRecordsSignerNotRelayer() public {
        ERC2771Forwarder.ForwardRequestData memory request =
            _signedRequest(communicatorKey, abi.encodeCall(ModuleMock.act, ()));

        vm.prank(relayer);
        forwarder.execute(request);

        assertEq(module.lastActor(), communicator);
    }

    /// @dev A valid signature from an account without the role must still be rejected.
    function test_RevertWhen_MetaTxSignerLacksRole() public {
        uint256 strangerKey = 0xBAD;
        ERC2771Forwarder.ForwardRequestData memory request =
            _signedRequest(strangerKey, abi.encodeCall(ModuleMock.act, ()));

        vm.prank(relayer);
        vm.expectRevert();
        forwarder.execute(request);
        assertEq(module.lastActor(), address(0));
    }

    /// @dev The relayer cannot impersonate a communicator by changing `from` after signing.
    function test_RevertWhen_MetaTxFromDoesNotMatchSignature() public {
        ERC2771Forwarder.ForwardRequestData memory request =
            _signedRequest(0xBAD, abi.encodeCall(ModuleMock.act, ()));
        request.from = communicator;

        vm.prank(relayer);
        vm.expectRevert();
        forwarder.execute(request);
        assertEq(module.lastActor(), address(0));
    }

    /// @dev Builds and signs a forward request the way the relayer will receive it from a user.
    function _signedRequest(uint256 signerKey, bytes memory data)
        internal
        view
        returns (ERC2771Forwarder.ForwardRequestData memory request)
    {
        address signer = vm.addr(signerKey);
        uint48 deadline = uint48(block.timestamp + 1 hours);
        uint256 nonce = forwarder.nonces(signer);

        bytes32 structHash = keccak256(
            abi.encode(
                FORWARD_REQUEST_TYPEHASH,
                signer,
                address(module),
                uint256(0),
                uint256(200_000),
                nonce,
                deadline,
                keccak256(data)
            )
        );
        bytes32 digest = keccak256(abi.encodePacked("\x19\x01", _domainSeparator(), structHash));
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(signerKey, digest);

        request = ERC2771Forwarder.ForwardRequestData({
            from: signer,
            to: address(module),
            value: 0,
            gas: 200_000,
            deadline: deadline,
            data: data,
            signature: abi.encodePacked(r, s, v)
        });
    }

    /// @dev Rebuilds the forwarder's EIP-712 domain separator from its public domain fields.
    function _domainSeparator() internal view returns (bytes32) {
        (, string memory name, string memory version, uint256 chainId, address verifyingContract,,) =
            forwarder.eip712Domain();
        return keccak256(
            abi.encode(
                keccak256("EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)"),
                keccak256(bytes(name)),
                keccak256(bytes(version)),
                chainId,
                verifyingContract
            )
        );
    }
}
