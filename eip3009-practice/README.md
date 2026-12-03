# EIP-3009 Token — Gasless Transfer Authorizations

A learning project implementing the core concepts of **EIP-3009**, which allows ERC20 token transfers to be authorized through off-chain signatures.

The project uses Solidity, Foundry, OpenZeppelin, and EIP-712 typed-data signatures.

## Features

- ERC20 token implementation
- Initial supply of 1,000,000 E300 tokens
- `transferWithAuthorization()` — transfer tokens using a signed authorization
- `receiveWithAuthorization()` — receive tokens using a signed authorization, callable only by the recipient
- `cancelAuthorization()` — cancel an unused authorization
- Authorization nonce tracking to prevent reuse
- EIP-712 typed-data signature verification
- Signature recovery using OpenZeppelin ECDSA
- Foundry tests for successful and failing scenarios

## Tech Stack

- Solidity 0.8.38
- Foundry
- OpenZeppelin Contracts
- EIP-712
- EIP-3009

## Project Structure

```text
eip3009-practice/
├── src/
│   └── EIP3009Token.sol
├── test/
│   └── EIP3009Token.t.sol
├── script/
│   └── DeployEIP3009.s.sol
├── lib/
├── foundry.toml
└── README.md
```

## Installation

Clone the repository:

```bash
git clone <YOUR_REPOSITORY_URL>
cd eip3009-practice
```

Install dependencies:

```bash
forge install OpenZeppelin/openzeppelin-contracts
```

Build the project:

```bash
forge build
```

## Run Tests

Run all tests:

```bash
forge test
```

For detailed test output:

```bash
forge test -vvv
```

The test suite covers token supply, successful authorized transfers, invalid signatures, expired authorizations, nonce reuse, authorization cancellation, and other failure cases.

## Local Deployment

Start a local Anvil blockchain:

```bash
anvil
```

Open another terminal in the project directory and deploy:

```bash
forge script script/DeployEIP3009.s.sol:DeployEIP3009 \
--rpc-url http://127.0.0.1:8545 \
--broadcast \
--private-key $PRIVATE_KEY
```

For local testing only, you can use an Anvil-generated account key. Never use or publish a real wallet's private key.

## Verify Deployment

After deployment, use the contract address returned by the deployment command.

Check token name:

```bash
cast call <CONTRACT_ADDRESS> "name()(string)" \
--rpc-url http://127.0.0.1:8545
```

Check token symbol:

```bash
cast call <CONTRACT_ADDRESS> "symbol()(string)" \
--rpc-url http://127.0.0.1:8545
```

Check total supply:

```bash
cast call <CONTRACT_ADDRESS> "totalSupply()(uint256)" \
--rpc-url http://127.0.0.1:8545
```

Check an account's balance:

```bash
cast call <CONTRACT_ADDRESS> "balanceOf(address)(uint256)" <WALLET_ADDRESS> \
--rpc-url http://127.0.0.1:8545
```

## Understanding EIP-3009

Normally, an ERC20 transfer is initiated by the token holder through a transaction.

EIP-3009 introduces authorization-based transfers. A token holder signs structured authorization data off-chain. Someone can then submit that authorization to the smart contract, which verifies the signature and executes the transfer.

The authorization includes:

- `from` — token owner's address
- `to` — recipient's address
- `value` — amount to transfer
- `validAfter` — time after which authorization becomes valid
- `validBefore` — expiry timestamp
- `nonce` — unique authorization identifier

The contract verifies the signature using EIP-712 and prevents the same authorization from being used more than once.

## Important Note

This is an educational implementation for learning Solidity, Foundry, EIP-712, and EIP-3009 concepts. It has not been audited and should not be used to manage real funds without further review and testing.