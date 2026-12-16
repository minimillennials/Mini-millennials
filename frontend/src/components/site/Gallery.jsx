import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Camera } from "lucide-react";
import { useSite } from "@/context/SiteContext";
import Reveal from "@/components/site/Reveal";
import { mediaUrl } from "@/lib/api";

const SPANS = [
  "md:col-span-2 md:row-span-2",
  "",
  "",
  "md:col-span-2",
  "",
  "md:row-span-2",
];

export default function Gallery() {
  const { gallery } = useSite();
  const [filter, setFilter] = useState("All");
  const [selected, setSelected] = useState(null);

  const categories = useMemo(
    () => ["All", ...new Set(gallery.map((g) => g.category).filter(Boolean))],
    [gallery]
  );
  const items = filter === "All" ? gallery : gallery.filter((g) => g.category === filter);

  return (
    <section id="classrooms" className="py-24 sm:py-32 bg-navy-dark relative overflow-hidden" data-testid="gallery-section">
      <div className="absolute top-40 -left-32 w-96 h-96 rounded-full bg-sprout/5 blur-3xl pointer-events-none" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <Reveal className="text-center">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-navy-dark bg-sprout px-3 py-1.5 rounded-full">
            Campus Tour
          </span>
          <h2 className="mt-5 font-display font-semibold text-3xl sm:text-4xl text-white tracking-tight">
            Step inside our classrooms
          </h2>
          <p className="mt-4 text-white/60 max-w-2xl mx-auto text-base">
            Sunlit rooms, sensory corners, art studios and a giant outdoor playground — every space is designed for little explorers.
          </p>
        </Reveal>

        <Reveal delay={0.1}>
          <div className="mt-10 flex flex-wrap justify-center gap-2.5" data-testid="gallery-filters">
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => setFilter(c)}
                className={`px-5 py-2 rounded-full text-sm font-bold transition-all duration-300 ${
                  filter === c
                    ? "bg-sprout text-navy-dark scale-105"
                    : "bg-white/5 text-white/70 border border-white/15 hover:border-sprout hover:text-sprout"
                }`}
                data-testid={`gallery-filter-${c.toLowerCase().replace(/[^a-z]+/g, "-")}`}
              >
                {c}
              </button>
            ))}
          </div>
        </Reveal>

        <motion.div layout className="mt-12 grid grid-cols-2 md:grid-cols-4 auto-rows-[160px] sm:auto-rows-[200px] gap-4" data-testid="gallery-grid">
          <AnimatePresence mode="popLayout">
            {items.map((item, i) => (
              <motion.button
                layout
                key={item.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                onClick={() => setSelected(item)}
                className={`group relative rounded-3xl overflow-hidden text-left ${SPANS[i % SPANS.length]}`}
                data-testid={`gallery-item-${item.id}`}
              >
                <img
                  src={mediaUrl(item.url)}
                  alt={item.caption || item.category}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-navy-dark/85 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                <div className="absolute bottom-0 inset-x-0 p-4 translate-y-3 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-500">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-sprout">{item.category}</span>
                  <p className="text-white text-sm font-semibold mt-0.5">{item.caption}</p>
                </div>
              </motion.button>
            ))}
          </AnimatePresence>
        </motion.div>
      </div>

      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] bg-navy-dark/95 backdrop-blur-md flex items-center justify-center p-4 sm:p-10"
            onClick={() => setSelected(null)}
            data-testid="gallery-lightbox"
          >
            <button
              className="absolute top-5 right-5 w-11 h-11 rounded-full bg-sprout text-navy-dark flex items-center justify-center hover:rotate-90 transition-transform duration-300"
              data-testid="gallery-lightbox-close"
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
              <img src={mediaUrl(selected.url)} alt={selected.caption} className="w-full max-h-[70vh] object-cover rounded-3xl shadow-2xl" />
              <figcaption className="mt-4 flex items-center gap-3 justify-center">
                <Camera className="w-4 h-4 text-sprout" />
                <span className="text-white font-semibold">{selected.caption}</span>
                <span className="text-sprout text-xs font-bold uppercase tracking-widest">· {selected.category}</span>
              </figcaption>
            </motion.figure>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
