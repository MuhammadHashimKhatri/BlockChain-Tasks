// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Test} from "forge-std/Test.sol";
import {MultisigWallet} from "../src/MultisigWallet.sol";

contract MultisigWalletTest is Test {
    MultisigWallet wallet;

    address owner1 = address(0xA11CE);
    address owner2 = address(0xB0B);
    address owner3 = address(0xCAFE);

    address receiver = address(0xD00D);

    function setUp() public {
        address[] memory owners = new address[](3);

        owners[0] = owner1;
        owners[1] = owner2;
        owners[2] = owner3;

        wallet = new MultisigWallet(owners, 2);

        vm.deal(address(wallet), 10 ether);
    }

    function testOwners() public view {
        assertTrue(wallet.isOwner(owner1));
        assertTrue(wallet.isOwner(owner2));
        assertTrue(wallet.isOwner(owner3));

        assertEq(wallet.numConfirmationsRequired(), 2);
    }

    function testSubmitTransaction() public {
        vm.prank(owner1);

        wallet.submitTransaction(receiver, 1 ether, "");

        assertEq(wallet.getTransactionCount(), 1);
    }

    function testNonOwnerCannotSubmit() public {
        vm.expectRevert(bytes("Not owner"));

        wallet.submitTransaction(receiver, 1 ether, "");
    }

    function testApproveTransaction() public {
        vm.prank(owner1);
        wallet.submitTransaction(receiver, 1 ether, "");

        vm.prank(owner1);
        wallet.approveTransaction(0);

        assertTrue(wallet.isConfirmed(0, owner1));
    }

    function testCannotApproveTwice() public {
        vm.prank(owner1);
        wallet.submitTransaction(receiver, 1 ether, "");

        vm.prank(owner1);
        wallet.approveTransaction(0);

        vm.prank(owner1);
        vm.expectRevert(bytes("Transaction already confirmed"));

        wallet.approveTransaction(0);
    }

    function testCannotExecuteWithoutEnoughApprovals() public {
        vm.prank(owner1);
        wallet.submitTransaction(receiver, 1 ether, "");

        vm.prank(owner1);
        wallet.approveTransaction(0);

        vm.prank(owner1);
        vm.expectRevert(bytes("Cannot execute transaction"));

        wallet.executeTransaction(0);
    }

    function testExecuteTransaction() public {
        vm.prank(owner1);
        wallet.submitTransaction(receiver, 1 ether, "");

        vm.prank(owner1);
        wallet.approveTransaction(0);

        vm.prank(owner2);
        wallet.approveTransaction(0);

        vm.prank(owner1);
        wallet.executeTransaction(0);

        assertEq(receiver.balance, 1 ether);
    }

    function testCannotExecuteTwice() public {
        vm.prank(owner1);
        wallet.submitTransaction(receiver, 1 ether, "");

        vm.prank(owner1);
        wallet.approveTransaction(0);

        vm.prank(owner2);
        wallet.approveTransaction(0);

        vm.prank(owner1);
        wallet.executeTransaction(0);

        vm.prank(owner1);
        vm.expectRevert(bytes("Transaction already executed"));

        wallet.executeTransaction(0);
    }

    function testReceiveETH() public {
        vm.deal(address(this), 1 ether);

        (bool success,) = address(wallet).call{value: 1 ether}("");

        assertTrue(success);
        assertEq(address(wallet).balance, 11 ether);
    }
}
