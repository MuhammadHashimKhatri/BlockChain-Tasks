import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import Explorer from "@/components/Explorer";
import SendMoney from "@/components/SendMoney";
import UsdcSection from "@/components/UsdcSection";
import Features from "@/components/Features";
import Footer from "@/components/Footer";
export default function Home() {
    return (<>
      <Navbar />
      <main>
        <Hero />
        <Explorer />
        <SendMoney />
        <UsdcSection />
        <Features />
      </main>
      <Footer />
    </>);
}
