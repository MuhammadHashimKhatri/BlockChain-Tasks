import "server-only";
import { Contract, JsonRpcProvider } from "ethers";
import { getChain } from "@/lib/chains";
import { ERC20_ABI, USDC_ADDRESSES } from "@/lib/usdc";
export class ConfigError extends Error {
}
// Cache the first working public RPC per chain
const providers = new Map();
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), ms))]);
export async function getProvider(chainId) {
    const cached = providers.get(chainId);
    if (cached)
        return cached;
    const chain = getChain(chainId);
    if (!chain)
        throw new ConfigError("Unsupported network");
    for (const url of chain.rpcs) {
        const p = new JsonRpcProvider(url, chainId, { staticNetwork: true });
        try {
            await withTimeout(p.getBlockNumber(), 6000);
            providers.set(chainId, p);
            return p;
        }
        catch {
            p.destroy();
        }
    }
    throw new ConfigError(`Could not connect to ${chain.name}. Check your internet and try again.`);
}
const tokenMeta = new Map();
/** USDC contract bound to a provider (read) or wallet (write), plus its decimals/symbol. */
export async function getUsdc(chainId, runner) {
    const address = USDC_ADDRESSES[chainId];
    if (!address)
        throw new ConfigError("USDC is not available on this network");
    const contract = new Contract(address, ERC20_ABI, runner);
    let meta = tokenMeta.get(chainId);
    if (!meta) {
        const [decimals, symbol] = await Promise.all([contract.decimals(), contract.symbol()]);
        meta = { decimals: Number(decimals), symbol: String(symbol) };
        tokenMeta.set(chainId, meta);
    }
    return { contract, address, ...meta };
}
export function rpcErrorMessage(e) {
    const err = e;
    if (e instanceof ConfigError)
        return err.message;
    if (err.code === "INSUFFICIENT_FUNDS")
        return "Insufficient balance (amount + gas)";
    if (err.code === "NONCE_EXPIRED" || err.code === "REPLACEMENT_UNDERPRICED")
        return "A previous transaction is still pending. Try again shortly.";
    return err.shortMessage || err.message || "Transaction failed";
}
