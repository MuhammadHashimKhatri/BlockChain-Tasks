
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract EIP712Practice {
    // Transfer structure
    struct Transfer {
        address from;
        address to;
        uint256 amount;
        uint256 nonce;
        uint256 deadline;
    }

    // EIP-712 type hash
    bytes32 public constant TYPE_HASH = keccak256(
        "Transfer(address from,address to,uint256 amount,uint256 nonce,uint256 deadline)"
    );

    // EIP-712 domain type hash
    bytes32 public constant DOMAIN_TYPEHASH = keccak256(
        "EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)"
    );

    // Nonce tracking for each signer
    mapping(address => uint256) public nonces;

    // Domain separator
    function getDomainSeparator() public view returns (bytes32) {
        return keccak256(
            abi.encode(
                DOMAIN_TYPEHASH,
                keccak256(bytes("EIP712Practice")),
                keccak256(bytes("1")),
                block.chainid,
                address(this)
            )
        );
    }

    // Struct hash
    function getStructHash(
        address from,
        address to,
        uint256 amount,
        uint256 nonce,
        uint256 deadline
    ) public pure returns (bytes32) {
        return keccak256(
            abi.encode(
                TYPE_HASH,
                from,
                to,
                amount,
                nonce,
                deadline
            )
        );
    }

    // Final EIP-712 digest
    function getDigest(
        address from,
        address to,
        uint256 amount,
        uint256 nonce,
        uint256 deadline
    ) public view returns (bytes32) {
        bytes32 domainSeparator = getDomainSeparator();

        bytes32 structHash = getStructHash(
            from,
            to,
            amount,
            nonce,
            deadline
        );

        return keccak256(
            abi.encodePacked(
                "\x19\x01",
                domainSeparator,
                structHash
            )
        );
    }

    // Signature verification
    function verifySignature(
        address from,
        address to,
        uint256 amount,
        uint256 nonce,
        uint256 deadline,
        uint8 v,
        bytes32 r,
        bytes32 s
    ) public returns (address) {

        // Check deadline
        require(block.timestamp <= deadline, "Signature expired");

        // Check nonce
        require(nonce == nonces[from], "Invalid nonce");

        // Check v value
        require(v == 27 || v == 28, "Invalid v");

        // Check s value (prevent malleability)
        require(
            uint256(s) <=
            0x7FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF5D576E7357A4501DDFE92F46681B20A0,
            "Invalid s"
        );

        // Generate digest
        bytes32 digest = getDigest(
            from,
            to,
            amount,
            nonce,
            deadline
        );

        // Recover signer
        address signer = ecrecover(digest, v, r, s);

        require(signer != address(0), "Invalid signature");
        require(signer == from, "Invalid signer");

        // Increment nonce after successful verification
        nonces[from]++;

        return signer;
    }
}
