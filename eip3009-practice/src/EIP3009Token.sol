
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {EIP712} from "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";

contract EIP3009Token is ERC20, EIP712 {

    mapping(address => mapping(bytes32 => bool)) public authorizationState;

    bytes32 private constant TRANSFER_WITH_AUTHORIZATION_TYPEHASH =
        keccak256(
            "TransferWithAuthorization(address from,address to,uint256 value,uint256 validAfter,uint256 validBefore,bytes32 nonce)"
        );

    bytes32 private constant CANCEL_AUTHORIZATION_TYPEHASH =
        keccak256(
            "CancelAuthorization(address authorizer,bytes32 nonce)"
        );

    event AuthorizationUsed(address indexed authorizer, bytes32 indexed nonce);

    event AuthorizationCanceled(address indexed authorizer, bytes32 indexed nonce);

    constructor() ERC20("EIP3009 Token", "E300") EIP712("EIP3009 Token", "1") {
        _mint(msg.sender, 1000000 * 10 ** decimals());
    }

    function transferWithAuthorization(
        address from,
        address to,
        uint256 value,
        uint256 validAfter,
        uint256 validBefore,
        bytes32 nonce,
        uint8 v,
        bytes32 r,
        bytes32 s
    ) external {

        require(block.timestamp > validAfter, "Authorization not yet valid");
        require(block.timestamp < validBefore, "Authorization expired");
        require(!authorizationState[from][nonce], "Authorization already used");

        bytes32 structHash = keccak256(
            abi.encode(
                TRANSFER_WITH_AUTHORIZATION_TYPEHASH,
                from,
                to,
                value,
                validAfter,
                validBefore,
                nonce
            )
        );

        bytes32 digest = _hashTypedDataV4(structHash);

        address signer = ECDSA.recover(digest, v, r, s);

        require(signer == from, "Invalid signature");

        authorizationState[from][nonce] = true;

        emit AuthorizationUsed(from, nonce);

        _transfer(from, to, value);
    }


function receiveWithAuthorization(
    address from,
    address to,
    uint256 value,
    uint256 validAfter,
    uint256 validBefore,
    bytes32 nonce,
    uint8 v,
    bytes32 r,
    bytes32 s
) external {

    require(msg.sender == to, "Caller must be payee");
    require(block.timestamp > validAfter, "Authorization not yet valid");
    require(block.timestamp < validBefore, "Authorization expired");
    require(!authorizationState[from][nonce], "Authorization already used");

    bytes32 structHash = keccak256(
        abi.encode(
            TRANSFER_WITH_AUTHORIZATION_TYPEHASH,
            from,
            to,
            value,
            validAfter,
            validBefore,
            nonce
        )
    );

    bytes32 digest = _hashTypedDataV4(structHash);

    address signer = ECDSA.recover(digest, v, r, s);

    require(signer == from, "Invalid signature");

    authorizationState[from][nonce] = true;

    emit AuthorizationUsed(from, nonce);

    _transfer(from, to, value);
}


    function cancelAuthorization(
        address authorizer,
        bytes32 nonce,
        uint8 v,
        bytes32 r,
        bytes32 s
    ) external {

        require(!authorizationState[authorizer][nonce], "Authorization already used");

        bytes32 structHash = keccak256(
            abi.encode(
                CANCEL_AUTHORIZATION_TYPEHASH,
                authorizer,
                nonce
            )
        );

        bytes32 digest = _hashTypedDataV4(structHash);

        address signer = ECDSA.recover(digest, v, r, s);

        require(signer == authorizer, "Invalid signature");

        authorizationState[authorizer][nonce] = true;

        emit AuthorizationCanceled(authorizer, nonce);
    }

    function getDomainSeparator() external view returns (bytes32) {
    return _domainSeparatorV4();
 }
}
