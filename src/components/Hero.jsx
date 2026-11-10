export default function Hero() {
    return (<section id="home" className="relative overflow-hidden pt-32 pb-20 sm:pt-40 sm:pb-28">
      {/* glow blobs */}
      <div className="pointer-events-none absolute -top-32 left-1/2 h-[500px] w-[800px] -translate-x-1/2 rounded-full bg-indigo-600/25 blur-[120px]"/>
      <div className="pointer-events-none absolute top-40 right-0 h-72 w-72 rounded-full bg-fuchsia-600/20 blur-[100px]"/>

      <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 lg:grid-cols-2">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-indigo-400"/>
            Live on 6 networks
          </span>
          <h1 className="mt-5 text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
            Track & send crypto{" "}
            <span className="bg-gradient-to-r from-indigo-400 via-violet-400 to-fuchsia-400 bg-clip-text text-transparent">
              in one place
            </span>
          </h1>
          <p className="mt-5 max-w-lg text-lg text-gray-400">
            Look up the full transaction history of any MetaMask wallet, and send ETH straight from your own wallet,
            securely and in seconds.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#explorer" className="rounded-xl bg-gradient-to-r from-indigo-500 to-fuchsia-500 px-6 py-3 font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:opacity-90">
              Explore Transactions →
            </a>
            <a href="#send" className="rounded-xl border border-white/15 bg-white/5 px-6 py-3 font-semibold text-white transition hover:bg-white/10">
              Send Crypto
            </a>
          </div>
          <div className="mt-10 flex gap-8 text-sm">
            {[
            ["6+", "Networks"],
            ["3", "Tx types"],
            ["100%", "Non-custodial"],
        ].map(([n, l]) => (<div key={l}>
                <div className="text-2xl font-bold text-white">{n}</div>
                <div className="text-gray-500">{l}</div>
              </div>))}
          </div>
        </div>

        {/* Decorative preview card */}
        <div className="relative hidden lg:block">
          <div className="absolute -inset-4 rounded-3xl bg-gradient-to-br from-indigo-500/30 to-fuchsia-500/20 blur-2xl"/>
          <div className="relative rounded-3xl border border-white/10 bg-[#121729]/80 p-6 shadow-2xl backdrop-blur">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-400">Total Balance</span>
              <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs text-emerald-300">+2.4%</span>
            </div>
            <div className="mt-2 text-3xl font-bold text-white">
              3.2481 <span className="text-lg text-gray-400">ETH</span>
            </div>
            <div className="mt-6 space-y-3">
              {[
            { dir: "IN", amt: "+0.50 ETH", addr: "0x8f3a…21cd", t: "2 min ago" },
            { dir: "OUT", amt: "-0.12 ETH", addr: "0x1b7e…9a04", t: "1 hr ago" },
            { dir: "IN", amt: "+250 USDC", addr: "0x44c0…be17", t: "Yesterday" },
        ].map((r, i) => (<div key={i} className="flex items-center justify-between rounded-xl bg-white/5 px-4 py-3">
                  <div className="flex items-center gap-3">
                    <span className={`flex h-9 w-9 items-center justify-center rounded-full text-sm ${r.dir === "IN" ? "bg-emerald-500/15 text-emerald-300" : "bg-amber-500/15 text-amber-300"}`}>
                      {r.dir === "IN" ? "↓" : "↑"}
                    </span>
                    <div>
                      <div className="font-mono text-sm text-white">{r.addr}</div>
                      <div className="text-xs text-gray-500">{r.t}</div>
                    </div>
                  </div>
                  <span className={r.dir === "IN" ? "text-emerald-300" : "text-amber-300"}>{r.amt}</span>
                </div>))}
            </div>
          </div>
        </div>
      </div>
    </section>);
}
