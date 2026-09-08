import { Quote } from "lucide-react";
import { useSite } from "@/context/SiteContext";
import Reveal from "@/components/site/Reveal";

export default function About() {
  const { content } = useSite();

  return (
    <section id="about" className="py-24 sm:py-32 bg-cream relative" data-testid="about-section">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-5 gap-14">
          <div className="lg:col-span-2">
            <Reveal>
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-navy-dark bg-amber-300 border-2 border-black/70 px-3 py-1.5 rounded-full" data-testid="about-eyebrow">
                About Us
              </span>
              <h2 className="mt-5 font-display font-semibold text-3xl sm:text-4xl text-navy tracking-tight leading-tight">
                Our vision, curriculum & study style
              </h2>
              <p className="mt-6 text-base text-slate-600 leading-relaxed" data-testid="about-intro">
                {content.about_intro}
              </p>
            </Reveal>

            <Reveal delay={0.15}>
              <div className="mt-9 bg-navy-dark rounded-3xl p-7 relative overflow-hidden" data-testid="founder-note-card">
                <Quote className="absolute -top-2 -right-2 w-24 h-24 text-sprout/10" />
                <p className="text-white/85 leading-relaxed italic relative z-10">“{content.founder_note}”</p>
                <div className="mt-5 flex items-center gap-3 relative z-10">
                  <span className="w-10 h-10 rounded-full bg-sprout flex items-center justify-center font-display font-bold text-navy-dark">
                    {content.founder_name?.charAt(0)}
                  </span>
                  <div>
                    <p className="text-white font-bold text-sm">{content.founder_name}</p>
                    <p className="text-sprout text-xs">{content.founder_role}</p>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>

          <div className="lg:col-span-3 flex flex-col gap-6">
            {content.chapters?.map((ch, i) => (
              <Reveal key={ch.title} delay={i * 0.12}>
                <div
                  className="group flex gap-6 bg-white rounded-3xl p-7 border border-slate-100 hover:border-sprout hover:shadow-xl hover:shadow-sprout/10 hover:-translate-y-1 transition-all duration-500"
                  data-testid={`about-chapter-${i + 1}`}
                >
                  <span className="font-display font-semibold text-5xl text-amber-500 group-hover:text-amber-600 transition-colors duration-500 leading-none shrink-0">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <h3 className="font-display font-semibold text-xl text-navy">{ch.title}</h3>
                    <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">{ch.text}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>

        <Reveal delay={0.1}>
          <div className="mt-16 grid grid-cols-2 lg:grid-cols-4 gap-4" data-testid="stats-band">
            {content.stats?.map((s, i) => (
              <div
                key={s.label}
                className={`rounded-3xl p-6 text-center transition-transform duration-500 hover:-translate-y-1.5 ${
                  i % 2 === 0 ? "bg-navy-dark" : "bg-sprout"
                }`}
                data-testid={`stat-card-${i}`}
              >
                <p className={`font-display font-semibold text-3xl sm:text-4xl ${i % 2 === 0 ? "text-sprout" : "text-navy-dark"}`}>
                  {s.value}
                </p>
                <p className={`mt-1.5 text-xs font-semibold ${i % 2 === 0 ? "text-white/70" : "text-navy-dark/70"}`}>
                  {s.label}
                </p>
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
