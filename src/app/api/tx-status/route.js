import { NextResponse } from "next/server";
import { getProvider, rpcErrorMessage } from "@/lib/serverWallet";
export async function GET(req) {
    const hash = req.nextUrl.searchParams.get("hash") || "";
    const chainId = Number(req.nextUrl.searchParams.get("chainid"));
    if (!/^0x[0-9a-fA-F]{64}$/.test(hash))
        return NextResponse.json({ error: "Invalid hash" }, { status: 400 });
    try {
        const receipt = await (await getProvider(chainId)).getTransactionReceipt(hash);
        if (!receipt)
            return NextResponse.json({ status: "pending" });
        return NextResponse.json({ status: receipt.status === 1 ? "success" : "failed" });
    }
    catch (e) {
        return NextResponse.json({ error: rpcErrorMessage(e) }, { status: 500 });
    }
}
