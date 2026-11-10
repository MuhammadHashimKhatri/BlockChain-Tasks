import { NextResponse } from "next/server";
import { getProvider, getUsdc, rpcErrorMessage } from "@/lib/serverWallet";
import { getChain } from "@/lib/chains";
import { isValidAddress } from "@/lib/format";
// USDC balanceOf(address)
export async function GET(req) {
    const sp = req.nextUrl.searchParams;
    const address = (sp.get("address") || "").trim();
    const chainId = Number(sp.get("chainid") || 11155111);
    if (!getChain(chainId))
        return NextResponse.json({ error: "Unsupported network" }, { status: 400 });
    if (!isValidAddress(address))
        return NextResponse.json({ error: "Invalid address" }, { status: 400 });
    try {
        const usdc = await getUsdc(chainId, await getProvider(chainId));
        const balance = await usdc.contract.balanceOf(address);
        return NextResponse.json({
            address,
            balance: balance.toString(),
            decimals: usdc.decimals,
            symbol: usdc.symbol,
            contract: usdc.address,
        });
    }
    catch (e) {
        return NextResponse.json({ error: rpcErrorMessage(e) }, { status: 500 });
    }
}
