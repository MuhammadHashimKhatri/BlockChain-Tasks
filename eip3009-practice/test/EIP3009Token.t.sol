
 // SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Test} from "forge-std/Test.sol";
import {EIP3009Token} from "../src/EIP3009Token.sol";

contract EIP3009TokenTest is Test {

    EIP3009Token token;

    uint256 ownerPrivateKey = 0xA11CE;
    address owner;
    address bob = address(0xB0B);

    uint256 constant INITIAL_SUPPLY = 1_000_000 * 1e18;

    bytes32 constant TRANSFER_TYPEHASH =
        keccak256(
            "TransferWithAuthorization(address from,address to,uint256 value,uint256 validAfter,uint256 validBefore,bytes32 nonce)"
        );

    function setUp() public {
        owner = vm.addr(ownerPrivateKey);

        vm.prank(owner);
        token = new EIP3009Token();

        vm.warp(1000);
    }

    function getSignature(
        uint256 privateKey,
        address from,
        address to,
        uint256 value,
        uint256 validAfter,
        uint256 validBefore,
        bytes32 nonce
    ) internal view returns (uint8 v, bytes32 r, bytes32 s) {

        bytes32 structHash = keccak256(
            abi.encode(
                TRANSFER_TYPEHASH,
                from,
                to,
                value,
                validAfter,
                validBefore,
                nonce
            )
        );

        bytes32 digest = keccak256(
            abi.encodePacked(
                "\x19\x01",
                token.getDomainSeparator(),
                structHash
            )
        );

        (v, r, s) = vm.sign(privateKey, digest);
    }

    function testInitialSupply() public view {
        assertEq(token.balanceOf(owner), INITIAL_SUPPLY);
    }

    function testTransferWithAuthorization() public {
        uint256 amount = 100 ether;

        uint256 validAfter = 500;
        uint256 validBefore = 2000;

        bytes32 nonce = keccak256("nonce-1");

        (uint8 v, bytes32 r, bytes32 s) = getSignature(
            ownerPrivateKey,
            owner,
            bob,
            amount,
            validAfter,
            validBefore,
            nonce
        );

        token.transferWithAuthorization(
            owner,
            bob,
            amount,
            validAfter,
            validBefore,
            nonce,
            v,
            r,
            s
        );

        assertEq(token.balanceOf(bob), amount);
        assertEq(token.balanceOf(owner), INITIAL_SUPPLY - amount);
        assertTrue(token.authorizationState(owner, nonce));
    }

    function testInvalidSignatureReverts() public {
        bytes32 nonce = keccak256("nonce-2");

        (uint8 v, bytes32 r, bytes32 s) = getSignature(
            0xB0B,
            owner,
            bob,
            100 ether,
            500,
            2000,
            nonce
        );

        vm.expectRevert("Invalid signature");

        token.transferWithAuthorization(
            owner,
            bob,
            100 ether,
            500,
            2000,
            nonce,
            v,
            r,
            s
        );
    }

    function testExpiredAuthorizationReverts() public {
        bytes32 nonce = keccak256("nonce-3");

        (uint8 v, bytes32 r, bytes32 s) = getSignature(
            ownerPrivateKey,
            owner,
            bob,
            100 ether,
            500,
            999,
            nonce
        );

        vm.expectRevert("Authorization expired");

        token.transferWithAuthorization(
            owner,
            bob,
            100 ether,
            500,
            999,
            nonce,
            v,
            r,
            s
        );
    }

    function testAuthorizationCannotBeReused() public {
        bytes32 nonce = keccak256("nonce-4");

        (uint8 v, bytes32 r, bytes32 s) = getSignature(
            ownerPrivateKey,
            owner,
            bob,
            100 ether,
            500,
            2000,
            nonce
        );

        token.transferWithAuthorization(
            owner,
            bob,
            100 ether,
            500,
            2000,
            nonce,
            v,
            r,
            s
        );

        vm.expectRevert("Authorization already used");

        token.transferWithAuthorization(
            owner,
            bob,
            100 ether,
            500,
            2000,
            nonce,
            v,
            r,
            s
        );
    }


function testReceiveWithAuthorization() public {
    uint256 amount = 100 ether;
    uint256 validAfter = 500;
    uint256 validBefore = 2000;
    bytes32 nonce = keccak256("receive-nonce");

    (uint8 v, bytes32 r, bytes32 s) = getSignature(
        ownerPrivateKey,
        owner,
        bob,
        amount,
        validAfter,
        validBefore,
        nonce
    );

    vm.prank(bob);

    token.receiveWithAuthorization(
        owner,
        bob,
        amount,
        validAfter,
        validBefore,
        nonce,
        v,
        r,
        s
    );

    assertEq(token.balanceOf(bob), amount);
    assertTrue(token.authorizationState(owner, nonce));
}


function testCancelAuthorization() public {
    bytes32 nonce = keccak256("cancel-nonce");

    bytes32 typeHash = keccak256(
        "CancelAuthorization(address authorizer,bytes32 nonce)"
    );

    bytes32 structHash = keccak256(
        abi.encode(
            typeHash,
            owner,
            nonce
        )
    );

    bytes32 digest = keccak256(
        abi.encodePacked(
            "\x19\x01",
            token.getDomainSeparator(),
            structHash
        )
    );

    (uint8 v, bytes32 r, bytes32 s) = vm.sign(
        ownerPrivateKey,
        digest
    );

    token.cancelAuthorization(
        owner,
        nonce,
        v,
        r,
        s
    );

    assertTrue(token.authorizationState(owner, nonce));
}



function testAuthorizationNotYetValid() public {
    bytes32 nonce = keccak256("future-nonce");

    (uint8 v, bytes32 r, bytes32 s) = getSignature(
        ownerPrivateKey,
        owner,
        bob,
        100 ether,
        1500,
        2000,
        nonce
    );

    vm.expectRevert("Authorization not yet valid");

    token.transferWithAuthorization(
        owner,
        bob,
        100 ether,
        1500,
        2000,
        nonce,
        v,
        r,
        s
    );
}



function testReceiveAuthorizationWrongCaller() public {
    bytes32 nonce = keccak256("wrong-caller");

    (uint8 v, bytes32 r, bytes32 s) = getSignature(
        ownerPrivateKey,
        owner,
        bob,
        100 ether,
        500,
        2000,
        nonce
    );

    vm.expectRevert("Caller must be payee");

    token.receiveWithAuthorization(
        owner,
        bob,
        100 ether,
        500,
        2000,
        nonce,
        v,
        r,
        s
    );
}

function testCancelledAuthorizationCannotBeUsed() public {
    bytes32 nonce = keccak256("cancel-reuse");

    bytes32 typeHash = keccak256(
        "CancelAuthorization(address authorizer,bytes32 nonce)"
    );

    bytes32 structHash = keccak256(
        abi.encode(typeHash, owner, nonce)
    );

    bytes32 digest = keccak256(
        abi.encodePacked(
            "\x19\x01",
            token.getDomainSeparator(),
            structHash
        )
    );

    (uint8 v, bytes32 r, bytes32 s) = vm.sign(
        ownerPrivateKey,
        digest
    );

    token.cancelAuthorization(owner, nonce, v, r, s);

    (uint8 v2, bytes32 r2, bytes32 s2) = getSignature(
        ownerPrivateKey,
        owner,
        bob,
        100 ether,
        500,
        2000,
        nonce
    );

    vm.expectRevert("Authorization already used");

    token.transferWithAuthorization(
        owner,
        bob,
        100 ether,
        500,
        2000,
        nonce,
        v2,
        r2,
        s2
    );
}


function testInsufficientBalanceReverts() public {
    bytes32 nonce = keccak256("insufficient");

    uint256 amount = INITIAL_SUPPLY + 1;

    (uint8 v, bytes32 r, bytes32 s) = getSignature(
        ownerPrivateKey,
        owner,
        bob,
        amount,
        500,
        2000,
        nonce
    );

    vm.expectRevert();

    token.transferWithAuthorization(
        owner,
        bob,
        amount,
        500,
        2000,
        nonce,
        v,
        r,
        s
    );

    assertFalse(token.authorizationState(owner, nonce));
}



function testZeroAddressRecipientReverts() public {
    bytes32 nonce = keccak256("zero-address");

    (uint8 v, bytes32 r, bytes32 s) = getSignature(
        ownerPrivateKey,
        owner,
        address(0),
        100 ether,
        500,
        2000,
        nonce
    );

    vm.expectRevert();

    token.transferWithAuthorization(
        owner,
        address(0),
        100 ether,
        500,
        2000,
        nonce,
        v,
        r,
        s
    );
}

}
