"use client";
import { useEffect, useRef, useState } from "react";
import { useWallet } from "@/context/WalletContext";
import { getChain } from "@/lib/chains";
import { formatUnits, shortAddr } from "@/lib/format";
const LINKS = [
    { href: "#home", label: "Home" },
    { href: "#explorer", label: "Explorer" },
    { href: "#send", label: "Send" },
    { href: "#usdc", label: "USDC" },
    { href: "#about", label: "How it works" },
];
export default function Navbar() {
    const { account, chainId, balance, connect, disconnect, connecting } = useWallet();
    const [menuOpen, setMenuOpen] = useState(false);
    const [walletMenu, setWalletMenu] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const walletRef = useRef(null);
    const chain = chainId ? getChain(chainId) : undefined;
    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 10);
        const onClick = (e) => {
            if (walletRef.current && !walletRef.current.contains(e.target))
                setWalletMenu(false);
        };
        onScroll();
        window.addEventListener("scroll", onScroll);
        document.addEventListener("mousedown", onClick);
        return () => {
            window.removeEventListener("scroll", onScroll);
            document.removeEventListener("mousedown", onClick);
        };
    }, []);
    return (<header className={`fixed inset-x-0 top-0 z-50 transition-all ${scrolled ? "border-b border-white/10 bg-[#0b0f1a]/80 backdrop-blur-xl" : "bg-transparent"}`}>
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <a href="#home" className="flex items-center gap-2 text-lg font-bold text-white">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-sm">
            ⛓
          </span>
          ChainView
        </a>

        <ul className="hidden items-center gap-8 text-sm text-gray-300 md:flex">
          {LINKS.map((l) => (<li key={l.href}>
              <a href={l.href} className="transition hover:text-white">
                {l.label}
              </a>
            </li>))}
        </ul>

        <div className="flex items-center gap-2">
          {account ? (<div className="relative" ref={walletRef}>
              <button onClick={() => setWalletMenu((v) => !v)} className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 py-1.5 pl-3 pr-1.5 text-sm text-white transition hover:bg-white/10">
                <span className="hidden text-gray-300 sm:inline">
                  {balance !== null ? formatUnits(balance, 18, 4) : "…"} {chain?.symbol ?? "ETH"}
                </span>
                <span className="flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 font-mono text-xs">
                  <span className="h-2 w-2 rounded-full bg-emerald-400"/>
                  {shortAddr(account)}
                </span>
              </button>
              {walletMenu && (<div className="absolute right-0 mt-2 w-64 rounded-xl border border-white/10 bg-[#121729] p-3 text-sm shadow-2xl">
                  <div className="text-xs text-gray-400">Connected to</div>
                  <div className="mb-2 text-white">{chain?.name ?? `Chain ${chainId}`}</div>
                  <div className="mb-3 break-all font-mono text-xs text-gray-300">{account}</div>
                  <button onClick={() => navigator.clipboard.writeText(account)} className="mb-1 w-full rounded-lg px-3 py-2 text-left text-gray-300 hover:bg-white/5">
                    📋 Copy address
                  </button>
                  <button onClick={() => {
                    disconnect();
                    setWalletMenu(false);
                }} className="w-full rounded-lg px-3 py-2 text-left text-red-300 hover:bg-red-500/10">
                    ⏻ Disconnect
                  </button>
                </div>)}
            </div>) : (<button onClick={connect} disabled={connecting} className="rounded-full bg-gradient-to-r from-indigo-500 to-fuchsia-500 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:opacity-90 disabled:opacity-60">
              {connecting ? "Connecting…" : "🦊 Connect Wallet"}
            </button>)}

          <button onClick={() => setMenuOpen((v) => !v)} className="rounded-lg p-2 text-gray-300 hover:bg-white/5 md:hidden" aria-label="Menu">
            {menuOpen ? "✕" : "☰"}
          </button>
        </div>
      </nav>

      {menuOpen && (<ul className="border-t border-white/10 bg-[#0b0f1a]/95 px-4 py-3 backdrop-blur-xl md:hidden">
          {LINKS.map((l) => (<li key={l.href}>
              <a href={l.href} onClick={() => setMenuOpen(false)} className="block rounded-lg px-3 py-2.5 text-gray-300 hover:bg-white/5 hover:text-white">
                {l.label}
              </a>
            </li>))}
        </ul>)}
    </header>);
}
