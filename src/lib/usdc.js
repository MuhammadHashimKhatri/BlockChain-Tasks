/** Official (Circle) USDC contract addresses per chain. */
export const USDC_ADDRESSES = {
    1: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
    11155111: "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238",
    137: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359",
    56: "0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d", // Binance-Peg USDC (18 decimals)
    42161: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831",
    8453: "0x833589fCD6eDb6E08f4c2C9da5A2913f8E3bfB2",
};
export const ERC20_ABI = [
    "function balanceOf(address owner) view returns (uint256)",
    "function decimals() view returns (uint8)",
    "function symbol() view returns (string)",
    "function transfer(address to, uint256 amount) returns (bool)",
];
