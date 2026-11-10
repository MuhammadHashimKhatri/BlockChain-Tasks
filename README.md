# Wallet Transaction Viewer (Next.js)

Enter any MetaMask / Ethereum wallet address and the page shows that wallet's full transaction history (normal, internal and ERC-20 token transfers) using the Etherscan V2 API.

## Setup

1. Get a free API key: https://etherscan.io/myapikey (sign up, then click "Add" to create a key)
2. Copy `.env.example` to `.env.local` and paste in your key:
   ```
   ETHERSCAN_API_KEY=YOUR_KEY_HERE
   ```
3. Install and run:
   ```
   npm install
   npm run dev
   ```
4. Open http://localhost:3000

## Features
- Ethereum Mainnet, Sepolia, Polygon, BNB Chain, Arbitrum and Base (one Etherscan V2 key covers every chain)
- "Use MetaMask" button that fills in your connected wallet's address automatically
- Balance, IN/OUT badge, gas fee, success/failed status, explorer links
- Pagination (50 per page) and CSV export

The API key is used only on the server (`src/app/api/*`) and is never sent to the browser.

## Sending (ETH / USDC)
Every visitor connects their **own** MetaMask wallet. Transfers are signed in MetaMask; the site never holds a
private key. "Disconnect" in the wallet menu logs the wallet out and revokes the site's MetaMask access.

## Deploy to Vercel
1. Push this folder to a GitHub repo (`.env.local` is git-ignored, keep it that way).
2. On vercel.com → **Add New Project** → import the repo (framework: Next.js, defaults are fine).
3. **Settings → Environment Variables**: add `ETHERSCAN_API_KEY`. No other variable is needed.
4. Deploy. On phones, "Connect MetaMask" opens the site inside the MetaMask app.
