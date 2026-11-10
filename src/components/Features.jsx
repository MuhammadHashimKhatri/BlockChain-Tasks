import SectionHeading from "@/components/SectionHeading";
const FEATURES = [
    { icon: "🌐", title: "Multi-chain", desc: "Ethereum, Sepolia, Polygon, BNB Chain, Arbitrum and Base, all with one API key." },
    { icon: "🔐", title: "Secure by design", desc: "Non-custodial: you sign every transfer in your own MetaMask. We never see your private key." },
    { icon: "📊", title: "Full history", desc: "Normal, internal and ERC-20 token transfers, with IN/OUT, gas and status." },
    { icon: "⬇️", title: "CSV export", desc: "Download any page of transactions for spreadsheets or accounting." },
];
const STEPS = [
    { n: "01", title: "Connect MetaMask", desc: "Click Connect Wallet and approve the connection in MetaMask." },
    { n: "02", title: "Explore any wallet", desc: "Paste an address in the Explorer to see its complete activity." },
    { n: "03", title: "Send funds", desc: "Pick ETH or USDC, enter a recipient and amount, then approve it in MetaMask." },
];
export default function Features() {
    return (<section id="about" className="scroll-mt-20 py-20">
      <div className="mx-auto max-w-6xl px-4">
        <SectionHeading tag="How it works" title="Everything you need, nothing you don't" subtitle="A simple, fast and secure way to explore and move crypto."/>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => (<div key={f.title} className="group rounded-2xl border border-white/10 bg-white/[0.03] p-6 transition hover:-translate-y-1 hover:border-indigo-400/40 hover:bg-white/[0.06]">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/15 text-2xl">
                {f.icon}
              </div>
              <h3 className="font-semibold text-white">{f.title}</h3>
              <p className="mt-2 text-sm text-gray-400">{f.desc}</p>
            </div>))}
        </div>

        <div className="mt-16 grid gap-6 md:grid-cols-3">
          {STEPS.map((s) => (<div key={s.n} className="relative rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.05] to-transparent p-6">
              <div className="bg-gradient-to-r from-indigo-400 to-fuchsia-400 bg-clip-text text-4xl font-extrabold text-transparent">
                {s.n}
              </div>
              <h3 className="mt-3 text-lg font-semibold text-white">{s.title}</h3>
              <p className="mt-1 text-sm text-gray-400">{s.desc}</p>
            </div>))}
        </div>

        {/* CTA */}
        <div className="relative mt-16 overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-r from-indigo-600/40 to-fuchsia-600/30 p-10 text-center">
          <h3 className="text-2xl font-bold text-white sm:text-3xl">Ready to get started?</h3>
          <p className="mt-2 text-gray-200">Connect your wallet and make your first transfer in seconds.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <a href="#send" className="rounded-xl bg-white px-6 py-3 font-semibold text-gray-900 hover:bg-gray-100">
              Send Crypto
            </a>
            <a href="#explorer" className="rounded-xl border border-white/30 px-6 py-3 font-semibold text-white hover:bg-white/10">
              Explore Wallets
            </a>
          </div>
        </div>
      </div>
    </section>);
}
