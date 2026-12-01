
 // SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Script} from "forge-std/Script.sol";
import {SignedMessage} from "../src/SignedMessage.sol";

contract DeploySignedMessage is Script {
    function run() external returns (SignedMessage) {
        vm.startBroadcast();

        SignedMessage signedMessage = new SignedMessage();

        vm.stopBroadcast();

        return signedMessage;
    }
}
