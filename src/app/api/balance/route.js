import { NextResponse } from "next/server";
import { fetchEtherscan, EtherscanError } from "@/lib/etherscan";
import { isValidAddress } from "@/lib/format";
import { getChain } from "@/lib/chains";
export async function GET(req) {
    const sp = req.nextUrl.searchParams;
    const address = (sp.get("address") || "").trim();
    const chainId = Number(sp.get("chainid") || 1);
    if (!isValidAddress(address))
        return NextResponse.json({ error: "Invalid wallet address" }, { status: 400 });
    if (!getChain(chainId))
        return NextResponse.json({ error: "Unsupported network" }, { status: 400 });
    try {
        const balance = await fetchEtherscan(chainId, {
            module: "account",
            action: "balance",
            address,
            tag: "latest",
        });
        return NextResponse.json({ balance });
    }
    catch (e) {
        const err = e instanceof EtherscanError ? e : new EtherscanError("Unexpected error");
        return NextResponse.json({ error: err.message }, { status: err.status });
    }
}
