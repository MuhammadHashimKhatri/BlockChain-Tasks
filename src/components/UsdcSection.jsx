"use client";
import { useCallback, useEffect, useState } from "react";
import SectionHeading from "@/components/SectionHeading";
import ConnectGate, { WalletNetworkSelect } from "@/components/ConnectGate";
import { useWallet } from "@/context/WalletContext";
import { CHAINS, getChain } from "@/lib/chains";
import { USDC_ADDRESSES } from "@/lib/usdc";
import { readUsdc, sendUsdc, txErrorMessage, waitForTx } from "@/lib/browserWallet";
import { formatUnits, isValidAddress, parseUnits, shortAddr, toPlainUnits } from "@/lib/format";
/** Read-only balance lookup through the server's public RPC (works without a wallet). */
async function fetchUsdcBalance(address, chainId) {
    const r = await fetch(`/api/usdc/balance?address=${address}&chainid=${chainId}`);
    const d = await r.json();
    if (!r.ok)
        throw new Error(d.error);
    return { balance: BigInt(d.balance), decimals: d.decimals, symbol: d.symbol, contract: d.contract };
}
const inputCls = "w-full rounded-xl border bg-black/30 px-4 py-3 text-sm text-white placeholder:text-gray-500 focus:outline-none";
export default function UsdcSection() {
    const { account, chainId: walletChainId, balance: ethBalance, bumpTx, refreshBalance } = useWallet();
    const [fn, setFn] = useState("balanceOf");
    const [readChainId, setReadChainId] = useState(11155111);
    // balanceOf works on any chosen network; transfer always uses the wallet's current network
    const chainId = fn === "transfer" ? walletChainId : readChainId;
    const chain = chainId ? getChain(chainId) : undefined;
    // ---- balanceOf ----
    const [owner, setOwner] = useState("");
    const [checking, setChecking] = useState(false);
    const [result, setResult] = useState(null);
    const [checkError, setCheckError] = useState(null);
    async function checkBalance(e) {
        e?.preventDefault();
        if (!isValidAddress(owner))
            return setCheckError("Invalid address");
        setChecking(true);
        setCheckError(null);
        setResult(null);
        try {
            setResult({ ...(await fetchUsdcBalance(owner, readChainId)), address: owner });
        }
        catch (err) {
            setCheckError(err.message);
        }
        finally {
            setChecking(false);
        }
    }
    // ---- transfer (from the connected wallet) ----
    const [myUsdc, setMyUsdc] = useState(null);
    const [myUsdcError, setMyUsdcError] = useState(null);
    const [to, setTo] = useState("");
    const [amount, setAmount] = useState("");
    const [status, setStatus] = useState({ kind: "idle" });
    const busy = status.kind === "sending" || status.kind === "pending";
    const loadMyUsdc = useCallback(async () => {
        setMyUsdc(null);
        setMyUsdcError(null);
        if (!account || !walletChainId || !getChain(walletChainId))
            return;
        if (!USDC_ADDRESSES[walletChainId])
            return setMyUsdcError("USDC is not available on this network");
        try {
            setMyUsdc(await readUsdc(walletChainId, account));
        }
        catch (e) {
            setMyUsdcError(txErrorMessage(e));
        }
    }, [account, walletChainId]);
    // Load the connected wallet's own USDC balance as soon as it connects (and on network/account change)
    useEffect(() => {
        loadMyUsdc();
    }, [loadMyUsdc]);
    // When a wallet connects, prefill balanceOf with its address and follow its network
    useEffect(() => {
        if (!account)
            return;
        setOwner((o) => (o ? o : account));
        if (walletChainId && getChain(walletChainId))
            setReadChainId(walletChainId);
    }, [account, walletChainId]);
    useEffect(() => {
        if (!busy)
            setStatus({ kind: "idle" });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [account, walletChainId]);
    const dec = myUsdc?.decimals ?? 6;
    let amountError = null;
    let value = null;
    if (amount) {
        try {
            value = parseUnits(amount, dec);
            if (value <= 0n)
                amountError = "Amount must be greater than 0";
            else if (myUsdc && value > myUsdc.balance)
                amountError = "Insufficient USDC balance";
        }
        catch (e) {
            amountError = e.message;
        }
    }
    const toError = to && !isValidAddress(to) ? "Invalid address" : null;
    const canTransfer = !!account && !!chain && !!myUsdc && isValidAddress(to) && value !== null && !amountError && !busy;
    async function transfer(e) {
        e.preventDefault();
        if (!canTransfer || !account || !chain || value === null)
            return;
        if (!chain.testnet && !confirm(`Transfer ${amount} USDC on ${chain.name}? This is REAL money.`))
            return;
        setStatus({ kind: "sending" });
        try {
            const tx = await sendUsdc(chain.id, to, value); // MetaMask popup
            setStatus({ kind: "pending", hash: tx.hash });
            setStatus({ kind: await waitForTx(tx), hash: tx.hash });
            setAmount("");
            await Promise.all([loadMyUsdc(), refreshBalance()]);
            bumpTx(account);
        }
        catch (err) {
            setStatus({ kind: "error", message: txErrorMessage(err) });
        }
    }
    const usdcAddr = chainId ? USDC_ADDRESSES[chainId] : undefined;
    const selectCls = `${inputCls} border-white/10 focus:border-sky-400`;
    return (<section id="usdc" className="relative scroll-mt-20 py-20">
      <div className="pointer-events-none absolute right-0 top-1/4 h-72 w-72 rounded-full bg-sky-600/15 blur-[100px]"/>
      <div className="relative mx-auto max-w-6xl px-4">
        <SectionHeading tag="USDC" title="USDC Token Functions" subtitle="Pick a contract function: check any wallet's USDC balance, or transfer USDC from your own connected wallet."/>

        <div className="mx-auto max-w-2xl rounded-3xl border border-white/10 bg-white/[0.04] p-6 shadow-2xl backdrop-blur sm:p-8">
          {/* Selectors */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm text-gray-300">Function</label>
              <select value={fn} disabled={busy} onChange={(e) => setFn(e.target.value)} className={selectCls}>
                <option value="balanceOf" className="bg-gray-900">
                  balanceOf: Check USDC balance
                </option>
                <option value="transfer" className="bg-gray-900">
                  transfer: Send USDC
                </option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm text-gray-300">Network</label>
              {fn === "transfer" && account ? (<WalletNetworkSelect disabled={busy} className={selectCls} onError={(message) => setStatus({ kind: "error", message })}/>) : (<select value={readChainId} disabled={busy || fn === "transfer"} onChange={(e) => {
                setReadChainId(Number(e.target.value));
                setResult(null);
            }} className={selectCls}>
                  {CHAINS.map((c) => (<option key={c.id} value={c.id} className="bg-gray-900">
                      {c.name}
                      {c.testnet ? " (test)" : ""}
                    </option>))}
                </select>)}
            </div>
          </div>

          {/* Contract badge */}
          {usdcAddr && chain && (<div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl bg-sky-500/10 px-4 py-2.5 text-xs text-sky-200">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-sky-500 text-[10px] font-bold text-white">
                $
              </span>
              USDC contract:
              <a href={`${chain.explorer}/token/${usdcAddr}`} target="_blank" rel="noreferrer" className="font-mono underline">
                {shortAddr(usdcAddr)} ↗
              </a>
              <code className="ml-auto text-sky-300/80">
                {fn === "balanceOf" ? "balanceOf(address)" : "transfer(address, uint256)"}
              </code>
            </div>)}

          <div className="my-6 h-px bg-white/10"/>

          {fn === "balanceOf" ? (<form onSubmit={checkBalance} className="space-y-4">
              {/* Connected wallet's own balance */}
              {account ? (<MyBalanceCard account={account} network={walletChainId ? getChain(walletChainId) : undefined} eth={ethBalance} usdc={myUsdc} usdcError={myUsdcError} onRefresh={() => {
                    loadMyUsdc();
                    refreshBalance();
                }}/>) : (<ConnectHint />)}

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-sm text-gray-300">Wallet address</label>
                  {account && (<button type="button" onClick={() => setOwner(account)} className="text-xs text-sky-300 hover:underline">
                      Use my wallet
                    </button>)}
                </div>
                <input value={owner} onChange={(e) => {
                setOwner(e.target.value.trim());
                setCheckError(null);
            }} placeholder="0x..." spellCheck={false} className={`${inputCls} font-mono ${owner && !isValidAddress(owner) ? "border-red-500/60" : "border-white/10 focus:border-sky-400"}`}/>
              </div>

              <button type="submit" disabled={checking || !isValidAddress(owner)} className="w-full rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 py-3.5 font-semibold text-white shadow-lg shadow-sky-500/20 transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40">
                {checking ? "Checking…" : "Check Balance"}
              </button>

              {checkError && (<div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">{checkError}</div>)}
              {result && chain && (<div className="rounded-2xl border border-sky-400/30 bg-gradient-to-br from-sky-500/15 to-indigo-500/10 p-6 text-center">
                  <div className="text-xs uppercase tracking-wide text-sky-300">USDC Balance</div>
                  <div className="mt-2 break-words text-4xl font-bold text-white">
                    {formatUnits(result.balance, result.decimals, result.decimals)}{" "}
                    <span className="text-xl text-gray-300">{result.symbol}</span>
                  </div>
                  <a href={`${chain.explorer}/token/${result.contract}?a=${result.address}`} target="_blank" rel="noreferrer" className="mt-2 inline-block break-all font-mono text-xs text-gray-400 hover:underline">
                    {result.address} ↗
                  </a>
                </div>)}
            </form>) : (<ConnectGate action="transfer USDC">
              <form onSubmit={transfer} className="space-y-4">
                {/* From */}
                <div className="rounded-2xl bg-black/30 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs text-gray-400">From (your wallet)</div>
                      <div className="mt-0.5 font-mono text-sm text-white" title={account ?? ""}>
                        {shortAddr(account ?? "")}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-semibold text-white">
                        {myUsdc ? `${formatUnits(myUsdc.balance, myUsdc.decimals, myUsdc.decimals)} USDC` : "—"}
                      </div>
                      <div className="text-xs text-gray-400">
                        Gas: {ethBalance !== null ? formatUnits(ethBalance, 18, 5) : "…"} {chain?.symbol ?? ""}
                      </div>
                    </div>
                  </div>
                  {myUsdcError && (<div className="mt-2 text-xs text-red-400">
                      ⚠ {myUsdcError}
                      <button type="button" onClick={loadMyUsdc} className="ml-2 underline">
                        Retry
                      </button>
                    </div>)}
                  {!chain && <div className="mt-2 text-xs text-red-400">Unsupported network. Pick one above.</div>}
                </div>
                {ethBalance === 0n && chain && (<p className="text-xs text-amber-300">
                    ⚠ You need some {chain.symbol} in your wallet to pay the gas fee for a USDC transfer.
                  </p>)}

                <div>
                  <label className="mb-1.5 block text-sm text-gray-300">Recipient address</label>
                  <input value={to} onChange={(e) => setTo(e.target.value.trim())} placeholder="0x..." spellCheck={false} disabled={busy} className={`${inputCls} font-mono ${toError ? "border-red-500/60" : "border-white/10 focus:border-sky-400"}`}/>
                  {toError && <p className="mt-1.5 text-xs text-red-400">{toError}</p>}
                </div>

                <div>
                  <label className="mb-1.5 block text-sm text-gray-300">Amount</label>
                  <div className={`flex items-center rounded-xl border bg-black/30 pr-2 ${amountError ? "border-red-500/60" : "border-white/10 focus-within:border-sky-400"}`}>
                    <input value={amount} onChange={(e) => setAmount(e.target.value.replace(",", "."))} placeholder="0.00" inputMode="decimal" disabled={busy} className="w-full bg-transparent px-4 py-3 text-lg text-white placeholder:text-gray-500 focus:outline-none"/>
                    <button type="button" disabled={!myUsdc || busy} onClick={() => myUsdc && setAmount(toPlainUnits(myUsdc.balance, myUsdc.decimals))} className="rounded-lg bg-sky-500/20 px-2.5 py-1 text-xs font-semibold text-sky-300 hover:bg-sky-500/30 disabled:opacity-40">
                      MAX
                    </button>
                    <span className="px-3 text-sm font-medium text-gray-400">USDC</span>
                  </div>
                  {amountError && <p className="mt-1.5 text-xs text-red-400">{amountError}</p>}
                </div>

                {chain && !chain.testnet && (<p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
                    ⚠ <b>{chain.name}</b> uses real USDC. Use Sepolia for testing (free test USDC: faucet.circle.com).
                  </p>)}

                <button type="submit" disabled={!canTransfer} className="w-full rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 py-3.5 font-semibold text-white shadow-lg shadow-sky-500/20 transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40">
                  {status.kind === "sending"
                ? "Confirm in MetaMask…"
                : status.kind === "pending"
                    ? "Confirming…"
                    : "Transfer USDC"}
                </button>

                <TransferStatus status={status} explorer={chain?.explorer ?? ""} onClose={() => setStatus({ kind: "idle" })}/>
              </form>
            </ConnectGate>)}
        </div>
      </div>
    </section>);
}
function MyBalanceCard({ account, network, eth, usdc, usdcError, onRefresh, }) {
    return (<div className="rounded-2xl border border-emerald-400/25 bg-gradient-to-br from-emerald-500/10 to-sky-500/10 p-5">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs uppercase tracking-wide text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400"/>
            Your wallet
          </div>
          <div className="mt-0.5 font-mono text-xs text-gray-400" title={account}>
            {shortAddr(account)} · {network?.name ?? "Unsupported network"}
          </div>
        </div>
        <button type="button" onClick={onRefresh} className="text-xs text-sky-300 hover:underline">
          ↻ Refresh
        </button>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-black/30 p-3">
          <div className="text-xs text-gray-400">USDC</div>
          <div className="mt-1 break-words text-xl font-bold text-white">
            {usdc ? formatUnits(usdc.balance, usdc.decimals, 2) : usdcError ? "—" : "…"}
          </div>
        </div>
        <div className="rounded-xl bg-black/30 p-3">
          <div className="text-xs text-gray-400">{network?.symbol ?? "ETH"}</div>
          <div className="mt-1 break-words text-xl font-bold text-white">
            {eth !== null ? formatUnits(eth, 18, 5) : "…"}
          </div>
        </div>
      </div>
      {usdcError && <p className="mt-2 text-xs text-amber-300">{usdcError}</p>}
    </div>);
}
function ConnectHint() {
    const { connect, connecting } = useWallet();
    return (<div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/20 p-4 text-sm text-gray-300">
      <span>🦊 Connect your wallet to see your own balance.</span>
      <button type="button" onClick={connect} disabled={connecting} className="rounded-lg bg-orange-500/20 px-3 py-1.5 text-xs font-semibold text-orange-300 hover:bg-orange-500/30 disabled:opacity-50">
        {connecting ? "Connecting…" : "Connect"}
      </button>
    </div>);
}
function TransferStatus({ status, explorer, onClose }) {
    if (status.kind === "idle" || status.kind === "sending")
        return null;
    const link = "hash" in status ? (<a href={`${explorer}/tx/${status.hash}`} target="_blank" rel="noreferrer" className="font-mono underline">
        {shortAddr(status.hash)} ↗
      </a>) : null;
    const styles = {
        pending: "border-sky-500/30 bg-sky-500/10 text-sky-200",
        success: "border-emerald-500/30 bg-emerald-500/10 text-emerald-200",
        failed: "border-red-500/30 bg-red-500/10 text-red-200",
        error: "border-red-500/30 bg-red-500/10 text-red-200",
    }[status.kind];
    return (<div className={`flex items-start justify-between gap-3 rounded-xl border p-4 text-sm ${styles}`}>
      <div className="flex items-start gap-2">
        {status.kind === "pending" && (<span className="mt-0.5 h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-sky-300 border-t-transparent"/>)}
        <div className="break-words">
          {status.kind === "pending" && <>USDC transfer submitted, waiting for confirmation… {link}</>}
          {status.kind === "success" && <>✅ USDC sent successfully! {link}</>}
          {status.kind === "failed" && <>❌ Transfer failed on-chain. {link}</>}
          {status.kind === "error" && <>{status.message}</>}
        </div>
      </div>
      {status.kind !== "pending" && (<button type="button" onClick={onClose} className="opacity-60 hover:opacity-100">
          ✕
        </button>)}
    </div>);
}
