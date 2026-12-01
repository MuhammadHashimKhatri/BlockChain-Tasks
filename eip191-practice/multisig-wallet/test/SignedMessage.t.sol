
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Test} from "forge-std/Test.sol";
import {SignedMessage} from "../src/SignedMessage.sol";

contract SignedMessageTest is Test {
    SignedMessage signedMessage;

    uint256 privateKey = 0xA11CE;
    address signer;

    function setUp() public {
        signedMessage = new SignedMessage();
        signer = vm.addr(privateKey);
    }

    function testMessageHash() public view {
        string memory message = "Hello Blockchain";

        bytes32 hash = signedMessage.getMessageHash(message);

        assertEq(hash, keccak256(bytes(message)));
    }

    function testSignMessage() public {
        string memory message = "Hello Blockchain";

        bytes32 messageHash =
            signedMessage.getEthSignedMessageHash(message);

        (uint8 v, bytes32 r, bytes32 s) =
            vm.sign(privateKey, messageHash);

        address recoveredSigner =
            ecrecover(messageHash, v, r, s);

        assertEq(recoveredSigner, signer);
    }

    function testVerifySignature() public {
        string memory message = "Hello Blockchain";

        bytes32 messageHash =
            signedMessage.getEthSignedMessageHash(message);

        (uint8 v, bytes32 r, bytes32 s) =
            vm.sign(privateKey, messageHash);

        bool isValid = signedMessage.verify(
            signer,
            message,
            v,
            r,
            s
        );

        assertTrue(isValid);
    }

    function testModifiedMessageShouldFail() public {
        string memory originalMessage = "Hello Blockchain";
        string memory modifiedMessage = "Hello Ethereum";

        bytes32 messageHash =
            signedMessage.getEthSignedMessageHash(originalMessage);

        (uint8 v, bytes32 r, bytes32 s) =
            vm.sign(privateKey, messageHash);

        bool isValid = signedMessage.verify(
            signer,
            modifiedMessage,
            v,
            r,
            s
        );

        assertFalse(isValid);
    }

    function getNonceMessageHash(
        string memory message,
        uint256 nonce
    ) internal view returns (bytes32) {
        bytes memory payload = abi.encodePacked(
            message,
            nonce,
            address(signedMessage),
            block.chainid
        );

        bytes32 hash = keccak256(
            abi.encodePacked(
                "\x19Ethereum Signed Message:\n",
                uintToString(payload.length),
                payload
            )
        );

        return hash;
    }

    function uintToString(
        uint256 value
    ) internal pure returns (string memory) {
        if (value == 0) return "0";

        uint256 temp = value;
        uint256 digits;

        while (temp != 0) {
            digits++;
            temp /= 10;
        }

        bytes memory buffer = new bytes(digits);

        while (value != 0) {
            digits--;
            buffer[digits] = bytes1(uint8(48 + value % 10));
            value /= 10;
        }

        return string(buffer);
    }

    function testVerifyWithNonce() public {
        string memory message = "Hello Blockchain";
        uint256 nonce = 0;

        bytes32 messageHash =
            getNonceMessageHash(message, nonce);

        (uint8 v, bytes32 r, bytes32 s) =
            vm.sign(privateKey, messageHash);

        bool isValid = signedMessage.verifyWithNonce(
            signer,
            message,
            nonce,
            v,
            r,
            s
        );

        assertTrue(isValid);
        assertEq(signedMessage.nonces(signer), 1);
    }

    function testReplayShouldFail() public {
        string memory message = "Hello Blockchain";
        uint256 nonce = 0;

        bytes32 messageHash =
            getNonceMessageHash(message, nonce);

        (uint8 v, bytes32 r, bytes32 s) =
            vm.sign(privateKey, messageHash);

        signedMessage.verifyWithNonce(
            signer,
            message,
            nonce,
            v,
            r,
            s
        );

        vm.expectRevert(bytes("Invalid nonce"));

        signedMessage.verifyWithNonce(
            signer,
            message,
            nonce,
            v,
            r,
            s
        );
    }

    function testWrongNonceShouldFail() public {
        string memory message = "Hello Blockchain";
        uint256 wrongNonce = 1;

        bytes32 messageHash =
            getNonceMessageHash(message, wrongNonce);

        (uint8 v, bytes32 r, bytes32 s) =
            vm.sign(privateKey, messageHash);

        vm.expectRevert(bytes("Invalid nonce"));

        signedMessage.verifyWithNonce(
            signer,
            message,
            wrongNonce,
            v,
            r,
            s
        );
    }

    function testWrongSignerShouldFail() public {
        string memory message = "Hello Blockchain";
        uint256 nonce = 0;

        bytes32 messageHash =
            getNonceMessageHash(message, nonce);

        (uint8 v, bytes32 r, bytes32 s) =
            vm.sign(privateKey, messageHash);

        vm.expectRevert(bytes("Invalid signature"));

        signedMessage.verifyWithNonce(
            address(0xBEEF),
            message,
            nonce,
            v,
            r,
            s
        );
    }
}
