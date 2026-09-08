import { Users, ShieldCheck, Puzzle, Tv, Camera, MapPin, Sparkles } from "lucide-react";
import Reveal from "@/components/site/Reveal";

const BENEFITS = [
  { icon: Users, title: "Tiny classes, giant attention", text: "Just 8 children per educator, so nobody's hand goes unheld and nobody's question goes unheard." },
  { icon: ShieldCheck, title: "Safety you can actually see", text: "CCTV-watched classrooms, secure gates, background-verified staff and first-aid certified educators." },
  { icon: Puzzle, title: "Learning disguised as play", text: "Phonics through puppet shows, maths through building blocks, science through gloriously messy fun." },
  { icon: Tv, title: "Smart-class giggles", text: "Audio-visual lessons, activity corners and colourful learning walls that make concepts stick for good." },
  { icon: Camera, title: "You miss nothing", text: "Daily photo updates — so office-time you still gets to see the masterpiece of the day." },
  { icon: MapPin, title: "Right in your neighbourhood", text: "25A Shamsul Huda Road — an easy hop from Park Circus, Beck Bagan and Ballygunge." },
];

export default function WhyUs() {
  return (
    <section id="why-us" className="py-24 sm:py-32 bg-cream relative overflow-hidden" data-testid="why-us-section">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-5 gap-12 items-start">
          <Reveal className="lg:col-span-2 lg:sticky lg:top-28">
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-navy-dark bg-sprout px-3 py-1.5 rounded-full">
              <Sparkles className="w-3.5 h-3.5" />
              Why Us
            </span>
            <h2 className="mt-5 font-display font-semibold text-3xl sm:text-4xl text-navy tracking-tight leading-tight">
              Why kids beg to come back <span className="text-sprout-dark">(and parents finally relax)</span>
            </h2>
            <p className="mt-6 text-base text-slate-600 leading-relaxed" data-testid="why-us-essay">
              Let's be honest — your child won't remember a shiny brochure. They'll remember the teacher who danced with
              them at circle time, the astronaut door they walk through every morning, and the day they counted to ten
              all by themselves and couldn't stop telling everyone. That's the school we've built. At Mini Millennials,
              learning hides inside games, good manners hide inside stories, and confidence sneaks up on children while
              they're far too busy having fun to notice. You get a safe, sunny campus in the heart of Kolkata; your
              child gets a second home they actually run towards.
            </p>
            <p className="mt-4 text-base text-slate-600 leading-relaxed font-semibold text-navy">
              Fair warning: they may not want to leave at 12 o'clock.
            </p>
          </Reveal>

          <div className="lg:col-span-3 grid sm:grid-cols-2 gap-5" data-testid="why-us-benefits">
            {BENEFITS.map((b, i) => (
              <Reveal key={b.title} delay={i * 0.08}>
                <div
                  className={`group h-full rounded-3xl p-7 transition-all duration-500 hover:-translate-y-1.5 hover:rotate-0 ${
                    i % 3 === 1
                      ? "bg-navy-dark hover:shadow-2xl hover:shadow-navy-dark/25 " + (i % 2 ? "rotate-1" : "-rotate-1")
                      : "bg-white border border-slate-100 hover:border-sprout hover:shadow-xl " + (i % 2 ? "rotate-1" : "-rotate-1")
                  }`}
                  data-testid={`why-us-card-${i}`}
                >
                  <span className="w-12 h-12 rounded-2xl bg-sprout flex items-center justify-center transition-transform duration-500 group-hover:rotate-12 group-hover:scale-110">
                    <b.icon className="w-6 h-6 text-navy-dark" />
                  </span>
                  <h3 className={`mt-4 font-display font-semibold text-lg ${i % 3 === 1 ? "text-white" : "text-navy"}`}>
                    {b.title}
                  </h3>
                  <p className={`mt-2 text-sm leading-relaxed ${i % 3 === 1 ? "text-white/70" : "text-slate-600"}`}>
                    {b.text}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
