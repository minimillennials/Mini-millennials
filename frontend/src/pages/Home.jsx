import { useEffect } from "react";
import Lenis from "lenis";
import { motion } from "framer-motion";
import { Sprout } from "lucide-react";
import { useSite } from "@/context/SiteContext";
import Navbar from "@/components/site/Navbar";
import Hero from "@/components/site/Hero";
import Marquee from "@/components/site/Marquee";
import About from "@/components/site/About";
import Classes from "@/components/site/Classes";
import WhyUs from "@/components/site/WhyUs";
import PlayArea from "@/components/site/PlayArea";
import Gallery from "@/components/site/Gallery";
import Contact from "@/components/site/Contact";
import Footer from "@/components/site/Footer";

export default function Home() {
  const { content, loading } = useSite();

  useEffect(() => {
    const lenis = new Lenis({ duration: 1.15, smoothWheel: true });
    window.__lenis = lenis;
    let raf;
    const loop = (time) => {
      lenis.raf(time);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      lenis.destroy();
      window.__lenis = null;
    };
  }, []);

  if (loading || !content) {
    return (
      <div className="min-h-screen bg-navy-dark flex flex-col items-center justify-center gap-5" data-testid="site-loader">
        <motion.div
          animate={{ scale: [1, 1.06, 1] }}
          transition={{ repeat: Infinity, duration: 2 }}
          className="bg-white rounded-3xl px-6 py-4 shadow-2xl"
        >
          <img src="/logo.png" alt="MINI MILLENNIALS logo" className="h-16 w-auto" />
        </motion.div>
      </div>
    );
  }

  return (
    <div className="bg-cream text-navy font-sans overflow-x-clip">
      <Navbar />
      <Hero />
      <Marquee />
      <About />
      <Classes />
      <PlayArea />
      <WhyUs />
      <Gallery />
      <Contact />
      <Footer />
    </div>
  );
}
