"use client";
import { BrowserProvider, Contract } from "ethers";
import { ERC20_ABI, USDC_ADDRESSES } from "@/lib/usdc";
/**
 * Everything here runs in the visitor's browser and goes through THEIR wallet (MetaMask).
 * The site never sees a private key: MetaMask shows a popup and the user signs it there.
 */
function provider() {
    const eth = window.ethereum;
    if (!eth)
        throw new Error("MetaMask not found. Install the MetaMask extension (or open this site in the MetaMask app).");
    // "any" lets the same provider survive a network switch in MetaMask
    return new BrowserProvider(eth, "any");
}
export async function getGasPrice() {
    const hex = (await window.ethereum.request({ method: "eth_gasPrice" }));
    return BigInt(hex);
}
export async function readUsdc(chainId, owner) {
    const address = USDC_ADDRESSES[chainId];
    if (!address)
        throw new Error("USDC is not available on this network");
    const c = new Contract(address, ERC20_ABI, provider());
    const [balance, decimals] = await Promise.all([c.balanceOf(owner), c.decimals()]);
    return { balance: BigInt(balance), decimals: Number(decimals) };
}
export async function sendNative(to, value) {
    const signer = await provider().getSigner();
    return signer.sendTransaction({ to, value });
}
export async function sendUsdc(chainId, to, value) {
    const address = USDC_ADDRESSES[chainId];
    if (!address)
        throw new Error("USDC is not available on this network");
    const signer = await provider().getSigner();
    const c = new Contract(address, ERC20_ABI, signer);
    return c.transfer(to, value);
}
/** Wait for the tx to be mined. Returns "success" or "failed". */
export async function waitForTx(tx) {
    try {
        const r = await tx.wait();
        return r && r.status === 1 ? "success" : "failed";
    }
    catch (e) {
        if (e.receipt)
            return "failed";
        throw e;
    }
}
export function txErrorMessage(e) {
    const err = e;
    if (err?.code === "ACTION_REJECTED" || err?.code === 4001)
        return "Transaction rejected in MetaMask.";
    if (err?.code === "INSUFFICIENT_FUNDS")
        return "Insufficient balance to pay amount + gas fee.";
    if (err?.code === -32002)
        return "A MetaMask request is already open. Check the MetaMask popup.";
    return err?.info?.error?.message || err?.shortMessage || err?.message || "Transaction failed";
}
