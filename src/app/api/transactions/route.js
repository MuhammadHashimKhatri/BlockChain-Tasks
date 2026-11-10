import { NextResponse } from "next/server";
import { fetchEtherscan, EtherscanError } from "@/lib/etherscan";
import { isValidAddress } from "@/lib/format";
import { getChain } from "@/lib/chains";
const ACTIONS = {
    normal: "txlist",
    internal: "txlistinternal",
    token: "tokentx",
};
const PAGE_SIZE = 50;
export async function GET(req) {
    const sp = req.nextUrl.searchParams;
    const address = (sp.get("address") || "").trim();
    const chainId = Number(sp.get("chainid") || 1);
    const type = (sp.get("type") || "normal");
    const page = Math.max(1, Number(sp.get("page") || 1));
    if (!isValidAddress(address))
        return NextResponse.json({ error: "Invalid wallet address" }, { status: 400 });
    if (!getChain(chainId))
        return NextResponse.json({ error: "Unsupported network" }, { status: 400 });
    if (!ACTIONS[type])
        return NextResponse.json({ error: "Invalid transaction type" }, { status: 400 });
    try {
        const txs = await fetchEtherscan(chainId, {
            module: "account",
            action: ACTIONS[type],
            address,
            startblock: "0",
            endblock: "99999999",
            page: String(page),
            offset: String(PAGE_SIZE),
            sort: "desc",
        });
        return NextResponse.json({ txs, page, hasMore: txs.length === PAGE_SIZE });
    }
    catch (e) {
        const err = e instanceof EtherscanError ? e : new EtherscanError("Unexpected error");
        return NextResponse.json({ error: err.message }, { status: err.status });
    }
}
