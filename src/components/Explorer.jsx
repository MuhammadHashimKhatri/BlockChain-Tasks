"use client";
import { useCallback, useEffect, useState } from "react";
import TxTable from "@/components/TxTable";
import SectionHeading from "@/components/SectionHeading";
import { useWallet } from "@/context/WalletContext";
import { CHAINS, getChain } from "@/lib/chains";
import { formatUnits, isValidAddress } from "@/lib/format";
const emptyTab = () => ({ txs: [], page: 1, hasMore: false, loading: false, error: null, loaded: false });
const emptyTabs = () => ({ normal: emptyTab(), internal: emptyTab(), token: emptyTab() });
const TABS = [
    { key: "normal", label: "Transactions" },
    { key: "internal", label: "Internal Txns" },
    { key: "token", label: "Token Transfers" },
];
export default function Explorer() {
    const wallet = useWallet();
    const [input, setInput] = useState("");
    const [chainId, setChainId] = useState(1);
    const [inputError, setInputError] = useState(null);
    const [query, setQuery] = useState(null);
    const [balance, setBalance] = useState({
        value: null,
        error: null,
        loading: false,
    });
    const [tab, setTab] = useState("normal");
    const [tabs, setTabs] = useState(emptyTabs);
    const chain = getChain(query?.chainId ?? chainId);
    const loadTab = useCallback(async (type, page) => {
        if (!query)
            return;
        setTabs((t) => ({ ...t, [type]: { ...t[type], loading: true, error: null } }));
        try {
            const qs = new URLSearchParams({
                address: query.address,
                chainid: String(query.chainId),
                type,
                page: String(page),
            });
            const res = await fetch(`/api/transactions?${qs}`);
            const data = await res.json();
            if (!res.ok)
                throw new Error(data.error || "Request failed");
            setTabs((t) => ({
                ...t,
                [type]: { txs: data.txs, page, hasMore: data.hasMore, loading: false, error: null, loaded: true },
            }));
        }
        catch (e) {
            setTabs((t) => ({
                ...t,
                [type]: { ...t[type], loading: false, loaded: true, error: e.message },
            }));
        }
    }, [query]);
    // New search → load balance
    useEffect(() => {
        if (!query)
            return;
        setBalance({ value: null, error: null, loading: true });
        const qs = new URLSearchParams({ address: query.address, chainid: String(query.chainId) });
        fetch(`/api/balance?${qs}`)
            .then(async (r) => {
            const d = await r.json();
            if (!r.ok)
                throw new Error(d.error);
            setBalance({ value: d.balance, error: null, loading: false });
        })
            .catch((e) => setBalance({ value: null, error: e.message, loading: false }));
    }, [query]);
    // Lazy-load a tab the first time it is opened
    useEffect(() => {
        if (query && !tabs[tab].loaded && !tabs[tab].loading)
            loadTab(tab, 1);
    }, [query, tab, tabs, loadTab]);
    function search(addr = input, cid = chainId) {
        const a = addr.trim();
        if (!isValidAddress(a)) {
            setInputError("Please enter a valid address (0x followed by 40 hex characters).");
            return;
        }
        setInputError(null);
        setTabs(emptyTabs());
        setTab("normal");
        setQuery({ address: a, chainId: cid, v: Date.now() });
    }
    // After a confirmed send, refresh if we are viewing the sender's wallet
    useEffect(() => {
        if (!wallet.txVersion || !query || !wallet.lastTxFrom)
            return;
        if (query.address.toLowerCase() === wallet.lastTxFrom.toLowerCase()) {
            // Etherscan indexes with a short delay
            const t = setTimeout(() => search(query.address, query.chainId), 4000);
            return () => clearTimeout(t);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [wallet.txVersion]);
    async function loadMyWallet() {
        const acc = wallet.account ?? (await wallet.connect());
        if (!acc)
            return;
        const cid = wallet.chainId && getChain(wallet.chainId) ? wallet.chainId : chainId;
        setInput(acc);
        setChainId(cid);
        search(acc, cid);
    }
    function exportCSV() {
        const rows = tabs[tab].txs;
        if (!rows.length)
            return;
        const isToken = tab === "token";
        const header = ["hash", "block", "timestamp", "from", "to", "value", "symbol", "status"];
        const lines = rows.map((tx) => [
            tx.hash,
            tx.blockNumber,
            new Date(Number(tx.timeStamp) * 1000).toISOString(),
            tx.from,
            tx.to || tx.contractAddress || "",
            formatUnits(tx.value, isToken ? Number(tx.tokenDecimal || 18) : 18, 18).replace(/,/g, ""),
            isToken ? tx.tokenSymbol || "" : chain.symbol,
            tx.isError === "1" || tx.txreceipt_status === "0" ? "failed" : "success",
        ].join(","));
        const blob = new Blob([[header.join(","), ...lines].join("\n")], { type: "text/csv" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `${query?.address}-${tab}-page${tabs[tab].page}.csv`;
        a.click();
        URL.revokeObjectURL(a.href);
    }
    const current = tabs[tab];
    return (<section id="explorer" className="scroll-mt-20 py-20">
      <div className="mx-auto max-w-6xl px-4">
        <SectionHeading tag="Explorer" title="Wallet Transaction History" subtitle="Paste any MetaMask / Ethereum address to see every transaction it has made."/>

        {/* Search card */}
        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 shadow-xl backdrop-blur sm:p-6">
          <form onSubmit={(e) => {
            e.preventDefault();
            search();
        }} className="flex flex-col gap-3 md:flex-row">
            <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="0x... wallet address" spellCheck={false} className="flex-1 rounded-xl border border-white/10 bg-black/30 px-4 py-3 font-mono text-sm text-white placeholder:text-gray-500 focus:border-indigo-400 focus:outline-none"/>
            <select value={chainId} onChange={(e) => setChainId(Number(e.target.value))} className="rounded-xl border border-white/10 bg-black/30 px-3 py-3 text-sm text-white focus:border-indigo-400 focus:outline-none">
              {CHAINS.map((c) => (<option key={c.id} value={c.id} className="bg-gray-900">
                  {c.name}
                </option>))}
            </select>
            <button type="submit" className="rounded-xl bg-indigo-500 px-6 py-3 text-sm font-semibold text-white transition hover:bg-indigo-400">
              Fetch Transactions
            </button>
            <button type="button" onClick={loadMyWallet} className="rounded-xl border border-orange-400/40 bg-orange-500/10 px-4 py-3 text-sm font-semibold text-orange-300 transition hover:bg-orange-500/20">
              🦊 My Wallet
            </button>
          </form>
          {inputError && <p className="mt-3 text-sm text-red-400">{inputError}</p>}
        </div>

        {query && (<>
            {/* Summary */}
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 sm:col-span-2">
                <div className="text-xs uppercase tracking-wide text-gray-400">Address</div>
                <a href={`${chain.explorer}/address/${query.address}`} target="_blank" rel="noreferrer" className="mt-1 block break-all font-mono text-sm text-indigo-300 hover:underline">
                  {query.address}
                </a>
                <div className="mt-2 text-xs text-gray-500">{chain.name}</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
                <div className="text-xs uppercase tracking-wide text-gray-400">Balance</div>
                <div className="mt-1 text-2xl font-semibold text-white">
                  {balance.loading ? (<span className="inline-block h-7 w-32 animate-pulse rounded bg-white/10"/>) : balance.error ? (<span className="text-sm text-red-400">{balance.error}</span>) : (<>
                      {formatUnits(balance.value || "0", 18, 6)}{" "}
                      <span className="text-base text-gray-400">{chain.symbol}</span>
                    </>)}
                </div>
              </div>
            </div>

            {/* Tabs */}
            <div className="mt-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex gap-1 overflow-x-auto rounded-xl border border-white/10 bg-white/[0.04] p-1">
                  {TABS.map((t) => (<button key={t.key} onClick={() => setTab(t.key)} className={`whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition ${tab === t.key ? "bg-indigo-500 text-white" : "text-gray-400 hover:text-white"}`}>
                      {t.label}
                    </button>))}
                </div>
                <button onClick={exportCSV} disabled={!current.txs.length} className="rounded-lg border border-white/10 px-4 py-2 text-sm text-gray-300 transition hover:bg-white/5 disabled:opacity-40">
                  ⬇ Export CSV
                </button>
              </div>

              {current.loading ? (<div className="flex items-center justify-center gap-3 rounded-xl border border-white/10 py-20 text-gray-400">
                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-indigo-400 border-t-transparent"/>
                  Loading transactions…
                </div>) : current.error ? (<div className="rounded-xl border border-red-500/30 bg-red-500/10 p-5 text-sm text-red-300">
                  <b>Error:</b> {current.error}
                  <button onClick={() => loadTab(tab, current.page)} className="ml-3 underline">
                    Retry
                  </button>
                </div>) : current.txs.length === 0 ? (<div className="rounded-xl border border-white/10 py-20 text-center text-gray-400">
                  No {TABS.find((t) => t.key === tab)?.label.toLowerCase()} found for this address.
                </div>) : (<TxTable txs={current.txs} type={tab} address={query.address} chain={chain}/>)}

              {/* Pagination */}
              {current.loaded && !current.error && (current.page > 1 || current.hasMore) && (<div className="mt-4 flex items-center justify-center gap-3 text-sm">
                  <button disabled={current.page <= 1 || current.loading} onClick={() => loadTab(tab, current.page - 1)} className="rounded-lg border border-white/10 px-4 py-2 text-gray-300 hover:bg-white/5 disabled:opacity-40">
                    ← Prev
                  </button>
                  <span className="text-gray-400">Page {current.page}</span>
                  <button disabled={!current.hasMore || current.loading} onClick={() => loadTab(tab, current.page + 1)} className="rounded-lg border border-white/10 px-4 py-2 text-gray-300 hover:bg-white/5 disabled:opacity-40">
                    Next →
                  </button>
                </div>)}
            </div>
          </>)}
      </div>
    </section>);
}
