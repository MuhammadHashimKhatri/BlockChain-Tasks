"use client";
import { formatTime, formatUnits, gasFee, shortAddr } from "@/lib/format";
export default function TxTable({ txs, type, address, chain }) {
    const me = address.toLowerCase();
    return (<div className="overflow-x-auto rounded-xl border border-white/10">
      <table className="w-full min-w-[900px] text-sm">
        <thead className="bg-white/5 text-left text-xs uppercase tracking-wide text-gray-400">
          <tr>
            <th className="px-4 py-3">Tx Hash</th>
            <th className="px-4 py-3">Block</th>
            <th className="px-4 py-3">Time</th>
            <th className="px-4 py-3">From</th>
            <th className="px-4 py-3"></th>
            <th className="px-4 py-3">To</th>
            <th className="px-4 py-3 text-right">Value</th>
            {type === "normal" && <th className="px-4 py-3 text-right">Gas Fee</th>}
            <th className="px-4 py-3">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5">
          {txs.map((tx, i) => {
            const from = tx.from?.toLowerCase();
            const to = (tx.to || tx.contractAddress || "").toLowerCase();
            const dir = from === me && to === me ? "SELF" : from === me ? "OUT" : "IN";
            const failed = tx.isError === "1" || tx.txreceipt_status === "0";
            const decimals = type === "token" ? Number(tx.tokenDecimal || 18) : 18;
            const symbol = type === "token" ? tx.tokenSymbol || "TOKEN" : chain.symbol;
            const fee = type === "normal" ? gasFee(tx.gasUsed, tx.gasPrice) : null;
            const toAddr = tx.to || tx.contractAddress;
            return (<tr key={`${tx.hash}-${i}`} className="hover:bg-white/[0.03]">
                <td className="px-4 py-3 font-mono">
                  <a href={`${chain.explorer}/tx/${tx.hash}`} target="_blank" rel="noreferrer" className="text-indigo-300 hover:text-indigo-200 hover:underline">
                    {shortAddr(tx.hash)}
                  </a>
                  {tx.functionName && (<div className="mt-0.5 max-w-[140px] truncate text-[11px] text-gray-500" title={tx.functionName}>
                      {tx.functionName.split("(")[0]}
                    </div>)}
                </td>
                <td className="px-4 py-3">
                  <a href={`${chain.explorer}/block/${tx.blockNumber}`} target="_blank" rel="noreferrer" className="text-gray-300 hover:underline">
                    {tx.blockNumber}
                  </a>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-gray-400">{formatTime(tx.timeStamp)}</td>
                <td className="px-4 py-3 font-mono">
                  <AddrLink addr={tx.from} chain={chain} highlight={from === me}/>
                </td>
                <td className="px-4 py-3">
                  <span className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${dir === "OUT"
                    ? "bg-amber-500/15 text-amber-300"
                    : dir === "IN"
                        ? "bg-emerald-500/15 text-emerald-300"
                        : "bg-gray-500/20 text-gray-300"}`}>
                    {dir}
                  </span>
                </td>
                <td className="px-4 py-3 font-mono">
                  {toAddr ? (<AddrLink addr={toAddr} chain={chain} highlight={to === me}/>) : (<span className="text-gray-500">Contract Creation</span>)}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right font-medium">
                  {formatUnits(tx.value, decimals)} <span className="text-gray-400">{symbol}</span>
                </td>
                {type === "normal" && (<td className="whitespace-nowrap px-4 py-3 text-right text-gray-400">
                    {fee !== null ? formatUnits(fee, 18, 6) : "—"}
                  </td>)}
                <td className="px-4 py-3">
                  {failed ? (<span className="rounded-md bg-red-500/15 px-2 py-0.5 text-[11px] font-semibold text-red-300">
                      Failed
                    </span>) : (<span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                      Success
                    </span>)}
                </td>
              </tr>);
        })}
        </tbody>
      </table>
    </div>);
}
function AddrLink({ addr, chain, highlight }) {
    return (<a href={`${chain.explorer}/address/${addr}`} target="_blank" rel="noreferrer" title={addr} className={highlight ? "text-white" : "text-gray-300 hover:text-indigo-200 hover:underline"}>
      {shortAddr(addr)}
    </a>);
}
