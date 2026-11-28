# Multisig Wallet

A Solidity multisignature wallet built with Foundry. Owners can submit transactions, approve them, and execute them once the required number of owners have approved.

## Requirements

- [Foundry](https://getfoundry.sh/)
- Git

## Get the code

Clone the repository with its Foundry dependency, then enter this project folder:

```shell
git clone --recurse-submodules https://github.com/MuhammadHashimKhatri/BlockChain-Tasks.git
cd BlockChain-Tasks/multisig-wallet
```

If you already cloned without submodules, run `git submodule update --init --recursive` from the repository root before building.

## Build and test

From this directory:

```shell
forge build
forge test
```

Check Solidity formatting with:

```shell
forge fmt --check
```

## Deploy locally

Start a local Ethereum node in one terminal:

```shell
anvil
```

In another terminal, from this directory, deploy to Anvil:

```shell
forge script script/MultisigWallet.s.sol:DeployMultisig --rpc-url http://127.0.0.1:8545 --broadcast --unlocked --sender 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266
```

The sample deployment configures three local Anvil owners and requires two confirmations. This script is intended for local development; review and update its owner addresses and confirmation threshold before deploying to another network.

## Wallet workflow

1. An owner calls `submitTransaction(to, value, data)`.
2. Owners call `approveTransaction(txIndex)` to approve it.
3. Once enough owners have approved, an owner calls `executeTransaction(txIndex)`.

The `value` is in wei, and `data` contains the encoded call data (or empty bytes for a plain ETH transfer).
