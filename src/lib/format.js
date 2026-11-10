export const isValidAddress = (a) => /^0x[a-fA-F0-9]{40}$/.test(a.trim());
export function formatUnits(value, decimals = 18, maxFrac = 6) {
    let v = typeof value === "bigint" ? value : BigInt(value || "0");
    const neg = v < 0n;
    if (neg)
        v = -v;
    const base = 10n ** BigInt(decimals);
    const whole = v / base;
    let frac = (v % base).toString().padStart(decimals, "0").slice(0, maxFrac).replace(/0+$/, "");
    if (!frac && v !== 0n && whole === 0n)
        return (neg ? "-" : "") + "<0." + "0".repeat(maxFrac - 1) + "1";
    const w = whole.toLocaleString("en-US");
    return (neg ? "-" : "") + (frac ? `${w}.${frac}` : w);
}
/** "0.05" → 50000000000000000n. Throws on invalid input. No floating point involved. */
export function parseUnits(amount, decimals = 18) {
    const s = amount.trim();
    if (!/^\d*\.?\d*$/.test(s) || s === "" || s === ".")
        throw new Error("Invalid amount");
    const [whole = "0", frac = ""] = s.split(".");
    if (frac.length > decimals)
        throw new Error(`Max ${decimals} decimal places`);
    return BigInt(whole || "0") * 10n ** BigInt(decimals) + BigInt(frac.padEnd(decimals, "0") || "0");
}
/** Plain (no thousands separators) decimal string, for putting back into an input. */
export function toPlainUnits(v, decimals = 18) {
    if (v <= 0n)
        return "0";
    const base = 10n ** BigInt(decimals);
    const frac = (v % base).toString().padStart(decimals, "0").replace(/0+$/, "");
    return `${v / base}${frac ? "." + frac : ""}`;
}
export const toHex = (v) => "0x" + v.toString(16);
export const gasFee = (gasUsed, gasPrice) => gasUsed && gasPrice ? BigInt(gasUsed) * BigInt(gasPrice) : null;
export const shortAddr = (a) => (a && a.length > 12 ? `${a.slice(0, 6)}…${a.slice(-4)}` : a || "—");
export const formatTime = (unix) => new Date(Number(unix) * 1000).toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
});
