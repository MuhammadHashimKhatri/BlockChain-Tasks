export default function Footer() {
    return (<footer className="border-t border-white/10 py-10">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-4 text-sm text-gray-400 md:flex-row">
        <div className="flex items-center gap-2 font-semibold text-white">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-xs">
            ⛓
          </span>
          ChainView
        </div>
        <nav className="flex flex-wrap justify-center gap-6">
          <a href="#home" className="hover:text-white">Home</a>
          <a href="#explorer" className="hover:text-white">Explorer</a>
          <a href="#send" className="hover:text-white">Send</a>
          <a href="#usdc" className="hover:text-white">USDC</a>
          <a href="#about" className="hover:text-white">How it works</a>
        </nav>
        <div>© {new Date().getFullYear()} ChainView · Powered by Etherscan & MetaMask</div>
      </div>
    </footer>);
}
