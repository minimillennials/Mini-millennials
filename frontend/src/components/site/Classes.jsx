import { GraduationCap, Clock } from "lucide-react";
import { useSite } from "@/context/SiteContext";
import Reveal from "@/components/site/Reveal";

export default function Classes() {
  const { content } = useSite();
  const classes = content.classes || [];

  return (
    <section id="classes" className="py-24 sm:py-32 bg-cream relative" data-testid="classes-section">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal className="text-center">
          <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-navy-dark bg-amber-300 border-2 border-black/70 px-3 py-1.5 rounded-full">
            <GraduationCap className="w-3.5 h-3.5" />
            Age Groups
          </span>
          <h2 className="mt-5 font-display font-semibold text-3xl sm:text-4xl text-navy tracking-tight">
            Find your child's class by age
          </h2>
          <p className="mt-4 text-slate-600 max-w-2xl mx-auto text-base">
            Match your child's age to the right class — from first wobbly steps at 1.5 years to confident, school-ready graduates at 5.5.
          </p>
        </Reveal>

        <div className="mt-14 grid md:grid-cols-2 gap-6" data-testid="classes-grid">
          {classes.map((cls, i) => (
            <Reveal key={cls.name} delay={i * 0.1}>
              <div
                className={`group h-full rounded-3xl p-8 sm:p-10 transition-all duration-500 hover:-translate-y-1.5 ${
                  i % 2 === 1
                    ? "bg-navy-dark hover:shadow-2xl hover:shadow-navy-dark/30"
                    : "bg-white border border-slate-100 hover:border-sprout hover:shadow-xl"
                }`}
                data-testid={`class-card-${cls.name.toLowerCase().replace(/[^a-z]+/g, "-")}`}
              >
                <div className="flex items-start justify-between gap-4">
                  <span className={`font-display font-semibold text-5xl leading-none transition-colors duration-500 ${
                    i % 2 === 1 ? "text-amber-400 group-hover:text-amber-300" : "text-amber-500 group-hover:text-amber-600"
                  }`}>
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className={`text-[11px] font-bold uppercase tracking-widest px-4 py-1.5 rounded-full ${
                    i % 2 === 1 ? "bg-sprout text-navy-dark" : "bg-navy-dark text-sprout"
                  }`}>
                    {cls.age}
                  </span>
                </div>
                <h3 className={`mt-5 font-display font-semibold text-2xl ${i % 2 === 1 ? "text-white" : "text-navy"}`}>
                  {cls.name}
                  {cls.tag && (
                    <span className={`block text-xs font-sans font-bold uppercase tracking-[0.18em] mt-1.5 ${i % 2 === 1 ? "text-sprout" : "text-sprout-dark"}`}>
                      {cls.tag}
                    </span>
                  )}
                </h3>
                <p className={`mt-4 text-sm leading-relaxed ${i % 2 === 1 ? "text-white/70" : "text-slate-600"}`}>
                  {cls.essay}
                </p>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.15}>
          <div className="mt-10 flex items-center justify-center gap-3 bg-navy-dark rounded-full px-6 py-4 w-fit mx-auto" data-testid="classes-timings-note">
            <Clock className="w-5 h-5 text-sprout shrink-0" />
            <p className="text-white text-sm font-semibold">
              All classes run <span className="text-sprout">9:00 AM – 12:00 PM</span>, Monday to Friday
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
