"use client";
import { useState } from "react";
import { useWallet } from "@/context/WalletContext";
import { CHAINS, getChain } from "@/lib/chains";
/** Shows a "Connect your wallet" card until the visitor connects their own MetaMask. */
export default function ConnectGate({ children, action = "send" }) {
    const { account, connect, connecting, hasMetaMask, error } = useWallet();
    if (account)
        return <>{children}</>;
    return (<div className="flex flex-col items-center gap-4 py-8 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-500/15 text-3xl">🦊</span>
      <div>
        <h3 className="text-lg font-semibold text-white">Connect your wallet to {action}</h3>
        <p className="mx-auto mt-1 max-w-sm text-sm text-gray-400">
          Funds are sent from <b>your own</b> MetaMask wallet. You approve every transaction in MetaMask, and this site
          never sees your private key.
        </p>
      </div>
      <button type="button" onClick={connect} disabled={connecting} className="rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 px-6 py-3 font-semibold text-white shadow-lg shadow-orange-500/20 transition hover:opacity-90 disabled:opacity-60">
        {connecting ? "Connecting…" : hasMetaMask ? "Connect MetaMask" : "Get MetaMask"}
      </button>
      {error && <p className="text-sm text-red-400">{error}</p>}
    </div>);
}
/** Network dropdown bound to the wallet's current network. Changing it asks MetaMask to switch. */
export function WalletNetworkSelect({ disabled, className, onError, }) {
    const { chainId, switchChain } = useWallet();
    const [switching, setSwitching] = useState(false);
    const supported = chainId ? getChain(chainId) : undefined;
    return (<>
      <select value={supported ? supported.id : ""} disabled={disabled || switching} onChange={async (e) => {
            setSwitching(true);
            try {
                await switchChain(Number(e.target.value));
            }
            catch (err) {
                const c = err.code;
                onError(c === 4001 ? "Network switch rejected in MetaMask." : err.message);
            }
            finally {
                setSwitching(false);
            }
        }} className={className}>
        {!supported && (<option value="" disabled className="bg-gray-900">
            Unsupported network, pick one
          </option>)}
        {CHAINS.map((c) => (<option key={c.id} value={c.id} className="bg-gray-900">
            {c.name}
            {c.testnet ? " (test)" : ""}
          </option>))}
      </select>
      {switching && <p className="mt-1.5 text-xs text-gray-400">Confirm the network switch in MetaMask…</p>}
    </>);
}
