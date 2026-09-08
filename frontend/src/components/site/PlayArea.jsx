import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Star, ShieldCheck, Puzzle, Users, X } from "lucide-react";
import Reveal from "@/components/site/Reveal";

const PHOTOS = [
  { src: "/play-1.jpg", caption: "The jungle gym corner — slides, hoops & ride-ons" },
  { src: "/play-2.jpg", caption: "Adventure wall & crawl tunnel" },
  { src: "/play-3.jpg", caption: "Ball pool & mini sports zone" },
];

const BENEFITS = [
  { icon: ShieldCheck, title: "100% child-safe toys", text: "Every toy is soft-edged, non-toxic and sanitised daily — safe enough for the tiniest hands." },
  { icon: Puzzle, title: "Play with a purpose", text: "Climbing, balancing, crawling and aiming quietly build motor skills, focus and problem-solving." },
  { icon: Users, title: "Friendships bloom here", text: "Sharing slides and team games teach cooperation and kindness better than any lesson ever could." },
];

export default function PlayArea() {
  const [selected, setSelected] = useState(null);

  return (
    <section id="play-area" className="py-24 sm:py-32 bg-[#15803D] relative overflow-hidden" data-testid="play-area-section">
      <div
        className="absolute inset-0 opacity-[0.09] pointer-events-none"
        style={{ backgroundImage: "radial-gradient(circle, #DCFCE7 1px, transparent 1px)", backgroundSize: "34px 34px" }}
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <Reveal className="text-center">
          <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[#15803D] bg-white px-4 py-1.5 rounded-full" data-testid="play-area-eyebrow">
            <Star className="w-3.5 h-3.5" fill="currentColor" />
            Star of Our Preschool
          </span>
          <h2 className="mt-5 font-display font-semibold text-4xl sm:text-5xl text-white tracking-wide uppercase">
            The Play Area
          </h2>
          <p className="mt-2 font-display font-medium text-lg text-[#DCFCE7]">every child dreams of</p>
          <p className="mt-5 text-white/80 max-w-3xl mx-auto text-base leading-relaxed" data-testid="play-area-description">
            Step into our jungle! Beneath a hand-painted mural of giraffes, lions and a smiling sun, our play area is
            where learning runs, climbs and giggles. Slides, mini basketball, ride-ons, a crawl tunnel, colourful cones
            and a ball pool — every single toy is child-safe, soft-edged and cleaned daily, all on cushioned artificial
            turf that forgives every tumble. To us, play isn't a break from learning — play IS the learning.
          </p>
        </Reveal>

        <div className="mt-14 grid md:grid-cols-3 gap-5" data-testid="play-area-photos">
          {PHOTOS.map((p, i) => (
            <Reveal key={p.src} delay={i * 0.1}>
              <button
                onClick={() => setSelected(p)}
                className="group relative rounded-3xl overflow-hidden w-full text-left shadow-xl"
                data-testid={`play-area-photo-${i}`}
              >
                <img
                  src={p.src}
                  alt={p.caption}
                  loading="lazy"
                  className="w-full h-64 object-cover transition-transform duration-700 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#14532D]/85 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                <p className="absolute bottom-0 inset-x-0 p-4 text-white text-sm font-semibold translate-y-3 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-500">
                  {p.caption}
                </p>
              </button>
            </Reveal>
          ))}
        </div>

        <div className="mt-12 grid sm:grid-cols-3 gap-5" data-testid="play-area-benefits">
          {BENEFITS.map((b, i) => (
            <Reveal key={b.title} delay={i * 0.1}>
              <div
                className={`group h-full rounded-3xl p-6 hover:-translate-y-1.5 transition-all duration-500 ${
                  i % 2 === 1 ? "bg-[#22C55E]" : "bg-[#DCFCE7]"
                }`}
                data-testid={`play-area-benefit-${i}`}
              >
                <span
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-transform duration-500 group-hover:rotate-12 group-hover:scale-110 ${
                    i % 2 === 1 ? "bg-[#DCFCE7]" : "bg-[#22C55E]"
                  }`}
                >
                  <b.icon className="w-6 h-6 text-[#15803D]" />
                </span>
                <h3 className={`mt-4 font-display font-semibold text-lg ${i % 2 === 1 ? "text-white" : "text-[#14532D]"}`}>
                  {b.title}
                </h3>
                <p className={`mt-2 text-sm leading-relaxed ${i % 2 === 1 ? "text-white/85" : "text-[#166534]"}`}>
                  {b.text}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>

      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] bg-[#14532D]/95 backdrop-blur-md flex items-center justify-center p-4 sm:p-10"
            onClick={() => setSelected(null)}
            data-testid="play-area-lightbox"
          >
            <button
              className="absolute top-5 right-5 w-11 h-11 rounded-full bg-white text-[#15803D] flex items-center justify-center hover:rotate-90 transition-transform duration-300"
              data-testid="play-area-lightbox-close"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
            <motion.figure
              initial={{ scale: 0.85, y: 30 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-4xl w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <img src={selected.src} alt={selected.caption} className="w-full max-h-[70vh] object-cover rounded-3xl shadow-2xl" />
              <figcaption className="mt-4 text-center text-white font-semibold">{selected.caption}</figcaption>
            </motion.figure>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
