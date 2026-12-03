
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Script} from "forge-std/Script.sol";
import {EIP3009Token} from "../src/EIP3009Token.sol";

contract DeployEIP3009 is Script {

    function run() external returns (EIP3009Token) {

        vm.startBroadcast();

        EIP3009Token token = new EIP3009Token();

        vm.stopBroadcast();

        return token;
    }
}
