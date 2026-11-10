import { Inter } from "next/font/google";
import { WalletProvider } from "@/context/WalletContext";
import "./globals.css";
const inter = Inter({ subsets: ["latin"] });
export const metadata = {
    title: "ChainView: Wallet Explorer & Send",
    description: "View all transactions of any MetaMask wallet and send crypto from your own wallet.",
};
export default function RootLayout({ children }) {
    return (<html lang="en" className="scroll-smooth">
      <body className={`${inter.className} antialiased`}>
        <WalletProvider>{children}</WalletProvider>
      </body>
    </html>);
}
