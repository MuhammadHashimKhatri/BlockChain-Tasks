"use client";
import { useCallback, useEffect, useState } from "react";
import SectionHeading from "@/components/SectionHeading";
import ConnectGate, { WalletNetworkSelect } from "@/components/ConnectGate";
import { useWallet } from "@/context/WalletContext";
import { getChain } from "@/lib/chains";
import { USDC_ADDRESSES } from "@/lib/usdc";
import { getGasPrice, readUsdc, sendNative, sendUsdc, txErrorMessage, waitForTx } from "@/lib/browserWallet";
import { formatUnits, isValidAddress, parseUnits, shortAddr, toPlainUnits } from "@/lib/format";
const GAS_LIMIT = 21000n;
const USDC_GAS_LIMIT = 65000n; // typical ERC-20 transfer (estimate)
const selectCls = "w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm text-white focus:border-indigo-400 focus:outline-none";
export default function SendMoney() {
    const { account, chainId, balance, bumpTx, refreshBalance } = useWallet();
    const chain = chainId ? getChain(chainId) : undefined;
    const [token, setToken] = useState("native");
    const [gasPrice, setGasPrice] = useState(null);
    const [usdc, setUsdc] = useState(null);
    const [usdcError, setUsdcError] = useState(false);
    const [to, setTo] = useState("");
    const [amount, setAmount] = useState("");
    const [status, setStatus] = useState({ kind: "idle" });
    const isUsdc = token === "usdc";
    const usdcSupported = !!(chain && USDC_ADDRESSES[chain.id]);
    const tokenSymbol = isUsdc ? "USDC" : (chain?.symbol ?? "ETH");
    const tokenDecimals = isUsdc ? (usdc?.decimals ?? 6) : 18;
    const tokenBalance = isUsdc ? (usdc?.balance ?? null) : balance;
    const estFee = gasPrice !== null ? gasPrice * (isUsdc ? USDC_GAS_LIMIT : GAS_LIMIT) : null;
    const busy = status.kind === "sending" || status.kind === "pending";
    // Gas price + USDC balance of the connected wallet, on its current network
    const loadExtra = useCallback(async () => {
        if (!account || !chainId || !getChain(chainId)) {
            setGasPrice(null);
            setUsdc(null);
            return;
        }
        getGasPrice()
            .then(setGasPrice)
            .catch(() => setGasPrice(null));
        if (USDC_ADDRESSES[chainId]) {
            try {
                setUsdc(await readUsdc(chainId, account));
                setUsdcError(false);
            }
            catch {
                setUsdc(null);
                setUsdcError(true);
            }
        }
        else {
            setUsdc(null);
            setUsdcError(false);
        }
    }, [account, chainId]);
    useEffect(() => {
        loadExtra();
    }, [loadExtra]);
    // Network/account changed in MetaMask: reset the form status
    useEffect(() => {
        if (!busy)
            setStatus({ kind: "idle" });
        if (chainId && !USDC_ADDRESSES[chainId])
            setToken("native");
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [chainId, account]);
    // --- validation ---
    const toError = to && !isValidAddress(to) ? "Invalid address" : null;
    let value = null;
    let amountError = null;
    if (amount) {
        try {
            value = parseUnits(amount, tokenDecimals);
            if (value <= 0n)
                amountError = "Amount must be greater than 0";
            else if (isUsdc) {
                if (usdc && value > usdc.balance)
                    amountError = "Insufficient USDC balance";
                else if (balance !== null && (estFee ?? 0n) > balance)
                    amountError = `Not enough ${chain?.symbol ?? "ETH"} for gas fee`;
            }
            else if (balance !== null && value + (estFee ?? 0n) > balance)
                amountError = "Insufficient balance (amount + gas)";
        }
        catch (e) {
            amountError = e.message;
        }
    }
    const sameAsSender = account && to && to.toLowerCase() === account.toLowerCase();
    const tokenReady = !isUsdc || (usdcSupported && !!usdc);
    const canSend = !!account && !!chain && tokenReady && isValidAddress(to) && value !== null && !amountError && !busy;
    function setMax() {
        if (isUsdc) {
            if (usdc)
                setAmount(toPlainUnits(usdc.balance, usdc.decimals));
            return;
        }
        if (balance === null)
            return;
        const max = balance - (estFee ?? 0n) * 2n; // buffer for gas price moves
        setAmount(max > 0n ? toPlainUnits(max) : "0");
    }
    async function send(e) {
        e.preventDefault();
        if (!canSend || !account || !chain || value === null)
            return;
        if (!chain.testnet && !confirm(`Send ${amount} ${tokenSymbol} on ${chain.name}? This is REAL money.`))
            return;
        setStatus({ kind: "sending" });
        try {
            // MetaMask popup opens here; the user signs with their own wallet
            const tx = isUsdc ? await sendUsdc(chain.id, to, value) : await sendNative(to, value);
            setStatus({ kind: "pending", hash: tx.hash });
            const result = await waitForTx(tx);
            setStatus({ kind: result, hash: tx.hash });
            setAmount("");
            await Promise.all([refreshBalance(), loadExtra()]);
            bumpTx(account);
        }
        catch (err) {
            setStatus({ kind: "error", message: txErrorMessage(err) });
        }
    }
    return (<section id="send" className="relative scroll-mt-20 py-20">
      <div className="pointer-events-none absolute left-0 top-1/3 h-72 w-72 rounded-full bg-indigo-600/15 blur-[100px]"/>
      <div className="relative mx-auto max-w-6xl px-4">
        <SectionHeading tag="Send" title="Send Crypto Instantly" subtitle="Connect your MetaMask and send ETH or USDC to any address. You approve every transfer in your own wallet."/>

        <div className="mx-auto grid max-w-4xl gap-6 lg:grid-cols-5">
          {/* Form card */}
          <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 shadow-2xl backdrop-blur sm:p-8 lg:col-span-3">
            <ConnectGate action="send crypto">
              <form onSubmit={send} className="space-y-5">
                {/* Network */}
                <div>
                  <label className="mb-1.5 block text-sm text-gray-300">Network</label>
                  <WalletNetworkSelect disabled={busy} className={selectCls} onError={(message) => setStatus({ kind: "error", message })}/>
                  {chain && !chain.testnet && (<p className="mt-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
                      ⚠ <b>{chain.name}</b> uses real money. Use Sepolia Testnet for testing.
                    </p>)}
                  {!chain && (<p className="mt-2 text-xs text-red-400">
                      Your MetaMask is on a network this site does not support. Pick one above.
                    </p>)}
                </div>

                {/* Token */}
                <div>
                  <label className="mb-1.5 block text-sm text-gray-300">Token</label>
                  <select value={token} disabled={busy || !chain} onChange={(e) => {
            setToken(e.target.value);
            setAmount("");
            setStatus({ kind: "idle" });
        }} className={selectCls}>
                    <option value="native" className="bg-gray-900">
                      {chain?.symbol ?? "ETH"} (native coin)
                    </option>
                    <option value="usdc" className="bg-gray-900" disabled={!usdcSupported}>
                      USDC{usdcSupported ? "" : " (not available on this network)"}
                    </option>
                  </select>
                  {isUsdc && usdcError && (<p className="mt-1.5 text-xs text-red-400">Could not load USDC balance on this network.</p>)}
                  {isUsdc && (<p className="mt-1.5 text-xs text-gray-400">
                      Gas fee is paid in {chain?.symbol ?? "ETH"}, so keep a little in your wallet.
                    </p>)}
                </div>

                {/* From */}
                <div className="rounded-2xl bg-black/30 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs text-gray-400">From (your wallet)</div>
                      {chain ? (<a href={`${chain.explorer}/address/${account}`} target="_blank" rel="noreferrer" className="mt-0.5 block font-mono text-sm text-white hover:underline" title={account ?? ""}>
                          {shortAddr(account ?? "")}
                        </a>) : (<div className="mt-0.5 font-mono text-sm text-white">{shortAddr(account ?? "")}</div>)}
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-gray-400">Balance</div>
                      <div className="mt-0.5 text-sm font-semibold text-white">
                        {tokenBalance !== null ? `${formatUnits(tokenBalance, tokenDecimals, 6)} ${tokenSymbol}` : "…"}
                      </div>
                      {isUsdc && balance !== null && (<div className="text-xs text-gray-400">
                          Gas: {formatUnits(balance, 18, 5)} {chain?.symbol}
                        </div>)}
                    </div>
                  </div>
                </div>

                {/* To */}
                <div>
                  <label className="mb-1.5 block text-sm text-gray-300">Recipient address</label>
                  <input value={to} onChange={(e) => setTo(e.target.value.trim())} placeholder="0x..." spellCheck={false} disabled={busy} className={`w-full rounded-xl border bg-black/30 px-4 py-3 font-mono text-sm text-white placeholder:text-gray-500 focus:outline-none ${toError ? "border-red-500/60" : "border-white/10 focus:border-indigo-400"}`}/>
                  {toError && <p className="mt-1.5 text-xs text-red-400">{toError}</p>}
                  {sameAsSender && <p className="mt-1.5 text-xs text-amber-300">This is your own address.</p>}
                </div>

                {/* Amount */}
                <div>
                  <label className="mb-1.5 block text-sm text-gray-300">Amount</label>
                  <div className={`flex items-center rounded-xl border bg-black/30 pr-2 ${amountError ? "border-red-500/60" : "border-white/10 focus-within:border-indigo-400"}`}>
                    <input value={amount} onChange={(e) => setAmount(e.target.value.replace(",", "."))} placeholder="0.00" inputMode="decimal" disabled={busy} className="w-full bg-transparent px-4 py-3 text-lg text-white placeholder:text-gray-500 focus:outline-none"/>
                    <button type="button" onClick={setMax} disabled={tokenBalance === null || busy} className="rounded-lg bg-indigo-500/20 px-2.5 py-1 text-xs font-semibold text-indigo-300 hover:bg-indigo-500/30 disabled:opacity-40">
                      MAX
                    </button>
                    <span className="px-3 text-sm font-medium text-gray-400">{tokenSymbol}</span>
                  </div>
                  {amountError && <p className="mt-1.5 text-xs text-red-400">{amountError}</p>}
                </div>

                {/* Summary */}
                <div className="space-y-1.5 rounded-xl bg-black/20 p-4 text-sm">
                  <Row label="Estimated gas fee" value={estFee !== null ? `${formatUnits(estFee, 18, 8)} ${chain?.symbol ?? ""}` : "—"}/>
                  <Row label="Total deducted" value={value === null || estFee === null
            ? "—"
            : isUsdc
                ? `${formatUnits(value, tokenDecimals, tokenDecimals)} USDC + ~${formatUnits(estFee, 18, 8)} ${chain?.symbol ?? ""}`
                : `${formatUnits(value + estFee, 18, 8)} ${chain?.symbol ?? ""}`} bold/>
                </div>

                <button type="submit" disabled={!canSend} className="w-full rounded-xl bg-gradient-to-r from-indigo-500 to-fuchsia-500 py-3.5 font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40">
                  {status.kind === "sending"
            ? "Confirm in MetaMask…"
            : status.kind === "pending"
                ? "Confirming…"
                : isUsdc
                    ? "Send USDC"
                    : "Send Money"}
                </button>

                <StatusBox status={status} explorer={chain?.explorer ?? ""} onClose={() => setStatus({ kind: "idle" })}/>
              </form>
            </ConnectGate>
          </div>

          {/* Info side */}
          <div className="space-y-4 lg:col-span-2">
            {[
            ["🦊", "Your own wallet", "Every visitor connects their own MetaMask. Money is sent only from the connected wallet."],
            ["🔐", "Non-custodial", "Transactions are signed inside MetaMask. This site never sees or stores a private key."],
            ["⏻", "Disconnect anytime", "Use the wallet menu at the top right to disconnect your wallet from this site."],
            ["🧪", "Test safely", "Use Sepolia with free test ETH from a faucet before sending real funds."],
        ].map(([icon, title, desc]) => (<div key={title} className="flex gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                <span className="text-2xl">{icon}</span>
                <div>
                  <div className="font-semibold text-white">{title}</div>
                  <div className="mt-1 text-sm text-gray-400">{desc}</div>
                </div>
              </div>))}
          </div>
        </div>
      </div>
    </section>);
}
function Row({ label, value, bold }) {
    return (<div className="flex justify-between gap-3">
      <span className="text-gray-400">{label}</span>
      <span className={`text-right ${bold ? "font-semibold text-white" : "text-gray-300"}`}>{value}</span>
    </div>);
}
function StatusBox({ status, explorer, onClose }) {
    if (status.kind === "idle" || status.kind === "sending")
        return null;
    const link = "hash" in status ? (<a href={`${explorer}/tx/${status.hash}`} target="_blank" rel="noreferrer" className="font-mono underline">
        {shortAddr(status.hash)} ↗
      </a>) : null;
    const styles = {
        pending: "border-indigo-500/30 bg-indigo-500/10 text-indigo-200",
        success: "border-emerald-500/30 bg-emerald-500/10 text-emerald-200",
        failed: "border-red-500/30 bg-red-500/10 text-red-200",
        error: "border-red-500/30 bg-red-500/10 text-red-200",
    }[status.kind];
    return (<div className={`flex items-start justify-between gap-3 rounded-xl border p-4 text-sm ${styles}`}>
      <div className="flex items-start gap-2">
        {status.kind === "pending" && (<span className="mt-0.5 h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-indigo-300 border-t-transparent"/>)}
        <div className="break-words">
          {status.kind === "pending" && <>Transaction submitted, waiting for confirmation… {link}</>}
          {status.kind === "success" && <>✅ Sent successfully! {link}</>}
          {status.kind === "failed" && <>❌ Transaction failed on-chain. {link}</>}
          {status.kind === "error" && <>{status.message}</>}
        </div>
      </div>
      {status.kind !== "pending" && (<button type="button" onClick={onClose} className="opacity-60 hover:opacity-100">
          ✕
        </button>)}
    </div>);
}
