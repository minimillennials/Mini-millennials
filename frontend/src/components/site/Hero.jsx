import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, Sparkles, Star, ShieldCheck, CalendarDays } from "lucide-react";
import { useSite } from "@/context/SiteContext";
import { scrollToId } from "@/lib/scroll";

const MaskedLine = ({ children, delay, className = "" }) => (
  <span className="block overflow-hidden pb-1">
    <motion.span
      className={`block ${className}`}
      initial={{ y: "110%" }}
      animate={{ y: 0 }}
      transition={{ duration: 0.95, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.span>
  </span>
);

export default function Hero() {
  const { content } = useSite();
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const yImg = useTransform(scrollYProgress, [0, 1], [0, -80]);
  const yText = useTransform(scrollYProgress, [0, 1], [0, -70]);
  const rotateImg = useTransform(scrollYProgress, [0, 1], [2, -2]);

  return (
    <section ref={ref} className="relative bg-navy-dark min-h-screen flex items-center overflow-hidden" data-testid="hero-section">
      <div className="absolute inset-0 opacity-[0.06] pointer-events-none"
        style={{ backgroundImage: "radial-gradient(circle, #FDE047 1px, transparent 1px)", backgroundSize: "34px 34px" }}
      />
      <motion.div
        className="absolute -top-24 -right-24 w-96 h-96 rounded-full border-[3px] border-sprout/15"
        animate={{ rotate: 360 }}
        transition={{ duration: 60, repeat: Infinity, ease: "linear" }}
      />
      <motion.div
        className="absolute bottom-16 left-[6%] hidden md:block"
        animate={{ y: [0, -16, 0], rotate: [0, 8, 0] }}
        transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
      >
        <Star className="w-10 h-10 text-sprout/50" fill="currentColor" />
      </motion.div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-32 pb-20 grid lg:grid-cols-2 gap-14 items-center relative z-10">
        <motion.div style={{ y: yText }}>
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.15 }}
            className="inline-flex items-center gap-2 bg-sprout/10 border border-sprout/30 text-sprout text-xs font-bold uppercase tracking-[0.2em] px-4 py-2 rounded-full mb-7"
            data-testid="hero-admissions-badge"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {content.admissions_note}
          </motion.div>

          <motion.img
            src="/logo.png"
            alt="MINI MILLENNIALS — where growing minds bloom"
            initial={{ opacity: 0, y: 50, rotate: -6, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, rotate: -2, scale: 1 }}
            transition={{ duration: 0.95, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="h-44 sm:h-60 lg:h-72 w-auto drop-shadow-[0_18px_35px_rgba(2,6,23,0.45)]"
            data-testid="hero-logo-card"
          />

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.6 }}
            className="mt-5 font-display font-medium text-sprout tracking-[0.3em] uppercase text-sm"
            data-testid="hero-established"
          >
            — Established in 2026 —
          </motion.p>

          <motion.p
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.85 }}
            className="mt-4 text-white/70 text-base sm:text-lg leading-relaxed max-w-xl"
            data-testid="hero-subtitle"
          >
            {content.hero_subtitle}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 1 }}
            className="mt-9 flex flex-wrap gap-4"
          >
            <button
              onClick={() => (window.location.href = "/admission")}
              className="group flex items-center gap-2.5 bg-sprout text-navy-dark font-bold px-7 py-4 rounded-full hover:bg-white transition-colors duration-300 shadow-[0_0_40px_-8px_rgba(253,224,71,0.45)]"
              data-testid="hero-admission-btn"
            >
              <CalendarDays className="w-5 h-5" />
              Apply for Admission
              <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1.5" />
            </button>
            <button
              onClick={() => (window.location.href = "/prospectus")}
              className="flex items-center gap-2 border-2 border-white/25 text-white font-bold px-7 py-4 rounded-full hover:border-sprout hover:text-sprout transition-colors duration-300"
              data-testid="hero-prospectus-btn"
            >
              View Prospectus
            </button>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 1.2 }}
            className="mt-10 flex flex-wrap gap-3"
          >
            {content.stats?.slice(0, 3).map((s) => (
              <div
                key={s.label}
                className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-full px-4 py-2"
                data-testid={`hero-stat-${s.label.toLowerCase().replace(/[^a-z]+/g, "-")}`}
              >
                <ShieldCheck className="w-4 h-4 text-sprout" />
                <span className="text-white font-bold text-sm">{s.value}</span>
                <span className="text-white/60 text-xs">{s.label}</span>
              </div>
            ))}
          </motion.div>
        </motion.div>

        <motion.div style={{ y: yImg, rotate: rotateImg }} className="relative -mt-4 lg:-mt-16">
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 60 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 1.1, delay: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="relative"
          >
            <div className="absolute -inset-3 rounded-[2.5rem] border-4 border-black translate-x-4 translate-y-4" />
            <div className="relative rounded-[2.5rem] overflow-hidden shadow-2xl shadow-black/50">
              <img
                src={content.hero_image}
                alt="Children learning and playing at Little Sprouts Preschool classroom"
                className="w-full h-auto object-cover"
                data-testid="hero-image"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-navy-dark/60 via-transparent to-transparent" />
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
