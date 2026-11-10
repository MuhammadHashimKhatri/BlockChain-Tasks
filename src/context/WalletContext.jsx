"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { getChain } from "@/lib/chains";
const WalletContext = createContext(null);
export const providerErrorMessage = (e) => {
    const err = e;
    if (err?.code === 4001)
        return "Request rejected in MetaMask.";
    if (err?.code === -32002)
        return "A MetaMask request is already open. Check the MetaMask popup.";
    return err?.message || "Something went wrong with MetaMask.";
};
const DISCONNECT_KEY = "wallet-disconnected";
const isDisconnected = () => {
    try {
        return localStorage.getItem(DISCONNECT_KEY) === "1";
    }
    catch {
        return false;
    }
};
const setDisconnected = (v) => {
    try {
        if (v)
            localStorage.setItem(DISCONNECT_KEY, "1");
        else
            localStorage.removeItem(DISCONNECT_KEY);
    }
    catch { }
};
export function WalletProvider({ children }) {
    const [hasMetaMask, setHasMetaMask] = useState(false);
    const [account, setAccount] = useState(null);
    const [chainId, setChainId] = useState(null);
    const [balance, setBalance] = useState(null);
    const [connecting, setConnecting] = useState(false);
    const [error, setError] = useState(null);
    const [txVersion, setTxVersion] = useState(0);
    const [lastTxFrom, setLastTxFrom] = useState(null);
    const refreshBalance = useCallback(async () => {
        const eth = window.ethereum;
        if (!eth || !account)
            return setBalance(null);
        try {
            const hex = (await eth.request({ method: "eth_getBalance", params: [account, "latest"] }));
            setBalance(BigInt(hex));
        }
        catch {
            setBalance(null);
        }
    }, [account]);
    // Detect MetaMask + restore an existing connection silently
    useEffect(() => {
        const eth = window.ethereum;
        if (!eth)
            return;
        setHasMetaMask(true);
        eth.request({ method: "eth_chainId" }).then((c) => setChainId(parseInt(c, 16))).catch(() => { });
        if (!isDisconnected()) {
            eth
                .request({ method: "eth_accounts" })
                .then((a) => setAccount(a[0] ?? null))
                .catch(() => { });
        }
        const onAccounts = (a) => setAccount(isDisconnected() ? null : (a[0] ?? null));
        const onChain = (c) => setChainId(parseInt(c, 16));
        eth.on?.("accountsChanged", onAccounts);
        eth.on?.("chainChanged", onChain);
        return () => {
            eth.removeListener?.("accountsChanged", onAccounts);
            eth.removeListener?.("chainChanged", onChain);
        };
    }, []);
    useEffect(() => {
        refreshBalance();
    }, [refreshBalance, chainId, txVersion]);
    const connect = useCallback(async () => {
        const eth = window.ethereum;
        if (!eth) {
            // On phones there is no extension: open this site inside the MetaMask app browser instead
            if (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) {
                window.location.href = `https://metamask.app.link/dapp/${window.location.host}${window.location.pathname}`;
                return null;
            }
            setError("MetaMask not found. Install the MetaMask browser extension.");
            window.open("https://metamask.io/download/", "_blank");
            return null;
        }
        setConnecting(true);
        setError(null);
        try {
            const a = (await eth.request({ method: "eth_requestAccounts" }));
            setDisconnected(false);
            setAccount(a[0] ?? null);
            return a[0] ?? null;
        }
        catch (e) {
            setError(providerErrorMessage(e));
            return null;
        }
        finally {
            setConnecting(false);
        }
    }, []);
    const disconnect = useCallback(() => {
        setDisconnected(true);
        setAccount(null);
        setBalance(null);
        setError(null);
        // Revoke this site's access in MetaMask too, so the next Connect asks again (real "logout").
        // Older wallets don't support this method; the local disconnect above still applies.
        window.ethereum
            ?.request({ method: "wallet_revokePermissions", params: [{ eth_accounts: {} }] })
            .catch(() => { });
    }, []);
    const switchChain = useCallback(async (id) => {
        const eth = window.ethereum;
        if (!eth)
            return;
        const hexId = "0x" + id.toString(16);
        try {
            await eth.request({ method: "wallet_switchEthereumChain", params: [{ chainId: hexId }] });
        }
        catch (e) {
            // 4902 = chain not added to MetaMask yet
            if (e.code === 4902) {
                const c = getChain(id);
                if (!c)
                    throw e;
                await eth.request({
                    method: "wallet_addEthereumChain",
                    params: [
                        {
                            chainId: hexId,
                            chainName: c.name,
                            nativeCurrency: { name: c.symbol, symbol: c.symbol, decimals: 18 },
                            rpcUrls: [c.rpcs[0]],
                            blockExplorerUrls: [c.explorer],
                        },
                    ],
                });
            }
            else
                throw e;
        }
    }, []);
    const bumpTx = useCallback((from) => {
        setLastTxFrom(from);
        setTxVersion((v) => v + 1);
    }, []);
    return (<WalletContext.Provider value={{
            hasMetaMask,
            account,
            chainId,
            balance,
            connecting,
            error,
            txVersion,
            lastTxFrom,
            connect,
            disconnect,
            refreshBalance,
            switchChain,
            bumpTx,
        }}>
      {children}
    </WalletContext.Provider>);
}
export function useWallet() {
    const ctx = useContext(WalletContext);
    if (!ctx)
        throw new Error("useWallet must be used inside WalletProvider");
    return ctx;
}
