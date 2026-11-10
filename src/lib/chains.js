export const CHAINS = [
    {
        id: 1,
        name: "Ethereum Mainnet",
        symbol: "ETH",
        explorer: "https://etherscan.io",
        rpcs: ["https://ethereum-rpc.publicnode.com", "https://eth.llamarpc.com", "https://cloudflare-eth.com"],
    },
    {
        id: 11155111,
        name: "Sepolia Testnet",
        symbol: "ETH",
        explorer: "https://sepolia.etherscan.io",
        rpcs: ["https://ethereum-sepolia-rpc.publicnode.com", "https://sepolia.drpc.org", "https://rpc.sepolia.org"],
        testnet: true,
    },
    {
        id: 137,
        name: "Polygon",
        symbol: "POL",
        explorer: "https://polygonscan.com",
        rpcs: ["https://polygon-bor-rpc.publicnode.com", "https://polygon-rpc.com"],
    },
    {
        id: 56,
        name: "BNB Smart Chain",
        symbol: "BNB",
        explorer: "https://bscscan.com",
        rpcs: ["https://bsc-rpc.publicnode.com", "https://bsc-dataseed.binance.org"],
    },
    {
        id: 42161,
        name: "Arbitrum One",
        symbol: "ETH",
        explorer: "https://arbiscan.io",
        rpcs: ["https://arbitrum-one-rpc.publicnode.com", "https://arb1.arbitrum.io/rpc"],
    },
    {
        id: 8453,
        name: "Base",
        symbol: "ETH",
        explorer: "https://basescan.org",
        rpcs: ["https://base-rpc.publicnode.com", "https://mainnet.base.org"],
    },
];
export const getChain = (id) => CHAINS.find((c) => c.id === id);
