
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract SignedMessage {
    mapping(address => uint256) public nonces;

    mapping(bytes32 => bool) public usedSignatures;

    event MessageVerified(
        address indexed signer,
        uint256 nonce,
        bytes32 messageHash
    );

    function getMessageHash(
        string memory message
    ) public pure returns (bytes32) {
        return keccak256(bytes(message));
    }

    function getEthSignedMessageHash(
        string memory message
    ) public pure returns (bytes32) {
        return keccak256(
            abi.encodePacked(
                "\x19Ethereum Signed Message:\n",
                uintToString(bytes(message).length),
                message
            )
        );
    }

    function verify(
        address signer,
        string memory message,
        uint8 v,
        bytes32 r,
        bytes32 s
    ) public pure returns (bool) {
        bytes32 messageHash = getEthSignedMessageHash(message);

        address recoveredSigner = ecrecover(
            messageHash,
            v,
            r,
            s
        );

        return recoveredSigner != address(0)
            && recoveredSigner == signer;
    }

    function verifyWithNonce(
        address signer,
        string memory message,
        uint256 nonce,
        uint8 v,
        bytes32 r,
        bytes32 s
    ) public returns (bool) {
        require(signer != address(0), "Invalid signer");

        require(
            nonce == nonces[signer],
            "Invalid nonce"
        );

        bytes32 messageHash = keccak256(
            abi.encodePacked(
                "\x19Ethereum Signed Message:\n",
                uintToString(
                    bytes(
                        abi.encodePacked(
                            message,
                            nonce,
                            address(this),
                            block.chainid
                        )
                    ).length
                ),
                abi.encodePacked(
                    message,
                    nonce,
                    address(this),
                    block.chainid
                )
            )
        );

        address recoveredSigner = ecrecover(
            messageHash,
            v,
            r,
            s
        );

        require(
            recoveredSigner != address(0)
                && recoveredSigner == signer,
            "Invalid signature"
        );

        nonces[signer]++;

        emit MessageVerified(signer, nonce, messageHash);

        return true;
    }

    function uintToString(
        uint256 value
    ) internal pure returns (string memory) {
        if (value == 0) {
            return "0";
        }

        uint256 temp = value;
        uint256 digits;

        while (temp != 0) {
            digits++;
            temp /= 10;
        }

        bytes memory buffer = new bytes(digits);

        while (value != 0) {
            digits--;
            buffer[digits] = bytes1(
                uint8(48 + (value % 10))
            );
            value /= 10;
        }

        return string(buffer);
    }
}
