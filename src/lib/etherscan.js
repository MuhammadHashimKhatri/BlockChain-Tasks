import "server-only";
const BASE_URL = "https://api.etherscan.io/v2/api";
export class EtherscanError extends Error {
    constructor(message, status = 502) {
        super(message);
        this.status = status;
    }
}
export async function fetchEtherscan(chainId, params) {
    const apiKey = process.env.ETHERSCAN_API_KEY;
    if (!apiKey || apiKey === "your_etherscan_api_key_here") {
        throw new EtherscanError("ETHERSCAN_API_KEY is missing. Add it to .env.local and restart the server.", 500);
    }
    const url = new URL(BASE_URL);
    url.search = new URLSearchParams({ chainid: String(chainId), ...params, apikey: apiKey }).toString();
    let res;
    try {
        res = await fetch(url, { cache: "no-store" });
    }
    catch {
        throw new EtherscanError("Could not reach Etherscan. Check your internet connection.");
    }
    if (!res.ok)
        throw new EtherscanError(`Etherscan HTTP error ${res.status}`);
    const data = (await res.json());
    if (data.status === "1")
        return data.result;
    // "No transactions found" is an empty list, not an error
    if (data.message?.startsWith("No transactions found") || data.message?.startsWith("No records found")) {
        return [];
    }
    const detail = typeof data.result === "string" ? data.result : data.message;
    if (/rate limit/i.test(detail))
        throw new EtherscanError("Rate limit reached. Wait a moment and try again.", 429);
    if (/invalid api key/i.test(detail))
        throw new EtherscanError("Invalid Etherscan API key.", 401);
    throw new EtherscanError(detail || "Unknown Etherscan error");
}
