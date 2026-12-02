
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Test} from "forge-std/Test.sol";
import {EIP712Practice} from "../src/EIP712Practice.sol";

contract EIP712PracticeTest is Test {

    EIP712Practice eip712;

    uint256 privateKey = 0xA11CE;
    address alice;

    function setUp() public {
        eip712 = new EIP712Practice();
        alice = vm.addr(privateKey);
    }

    // Test 1: Successful signature verification
    function testSignatureVerification() public {
        address bob = makeAddr("Bob");

        uint256 amount = 100;
        uint256 nonce = 0;
        uint256 deadline = block.timestamp + 1 days;

        bytes32 digest = eip712.getDigest(
            alice,
            bob,
            amount,
            nonce,
            deadline
        );

        (uint8 v, bytes32 r, bytes32 s) = vm.sign(
            privateKey,
            digest
        );

        address recoveredAddress = eip712.verifySignature(
            alice,
            bob,
            amount,
            nonce,
            deadline,
            v,
            r,
            s
        );

        assertEq(recoveredAddress, alice);
        assertEq(eip712.nonces(alice), 1);
    }

    // Test 2: Invalid signer
    function testInvalidSignerReverts() public {
        address bob = makeAddr("Bob");

        uint256 amount = 100;
        uint256 nonce = 0;
        uint256 deadline = block.timestamp + 1 days;

        bytes32 digest = eip712.getDigest(
            alice,
            bob,
            amount,
            nonce,
            deadline
        );

        uint256 wrongPrivateKey = 0xB0B;

        (uint8 v, bytes32 r, bytes32 s) = vm.sign(
            wrongPrivateKey,
            digest
        );

        vm.expectRevert("Invalid signer");

        eip712.verifySignature(
            alice,
            bob,
            amount,
            nonce,
            deadline,
            v,
            r,
            s
        );
    }

    // Test 3: Replay attack protection
    function testReplayAttackReverts() public {
        address bob = makeAddr("Bob");

        uint256 amount = 100;
        uint256 nonce = 0;
        uint256 deadline = block.timestamp + 1 days;

        bytes32 digest = eip712.getDigest(
            alice,
            bob,
            amount,
            nonce,
            deadline
        );

        (uint8 v, bytes32 r, bytes32 s) = vm.sign(
            privateKey,
            digest
        );

        // First verification
        eip712.verifySignature(
            alice,
            bob,
            amount,
            nonce,
            deadline,
            v,
            r,
            s
        );

        assertEq(eip712.nonces(alice), 1);

        // Reusing same signature should fail
        vm.expectRevert("Invalid nonce");

        eip712.verifySignature(
            alice,
            bob,
            amount,
            nonce,
            deadline,
            v,
            r,
            s
        );
    }

    // Test 4: Invalid nonce
    function testInvalidNonceReverts() public {
        address bob = makeAddr("Bob");

        uint256 amount = 100;
        uint256 wrongNonce = 1;
        uint256 deadline = block.timestamp + 1 days;

        bytes32 digest = eip712.getDigest(
            alice,
            bob,
            amount,
            wrongNonce,
            deadline
        );

        (uint8 v, bytes32 r, bytes32 s) = vm.sign(
            privateKey,
            digest
        );

        vm.expectRevert("Invalid nonce");

        eip712.verifySignature(
            alice,
            bob,
            amount,
            wrongNonce,
            deadline,
            v,
            r,
            s
        );
    }

    // Test 5: Expired signature
    function testExpiredSignatureReverts() public {
        address bob = makeAddr("Bob");

        uint256 amount = 100;
        uint256 nonce = 0;
        uint256 deadline = block.timestamp + 1 hours;

        bytes32 digest = eip712.getDigest(
            alice,
            bob,
            amount,
            nonce,
            deadline
        );

        (uint8 v, bytes32 r, bytes32 s) = vm.sign(
            privateKey,
            digest
        );

        // Move blockchain time beyond deadline
        vm.warp(deadline + 1);

        vm.expectRevert("Signature expired");

        eip712.verifySignature(
            alice,
            bob,
            amount,
            nonce,
            deadline,
            v,
            r,
            s
        );
    }
}
