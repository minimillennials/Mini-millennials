import { useEffect } from "react";
import { Link } from "react-router-dom";
import { Printer, ArrowRight, Check, Clock, FileText, Baby, ClipboardList, Sun, ShieldCheck, BookOpen, Sparkles, PartyPopper, Quote, Target, Heart, Lightbulb, Home, GraduationCap, Users, Phone, Hash, Globe, Palette, Activity, HeartHandshake } from "lucide-react";
import { useSite } from "@/context/SiteContext";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import Reveal from "@/components/site/Reveal";
import SocialLinks from "@/components/site/SocialLinks";

const DAY_SCHEDULE = [
  { time: "9:00 AM", activity: "Welcome, assembly & rhyme time" },
  { time: "9:20 AM", activity: "Circle time — stories, sharing & conversation" },
  { time: "9:45 AM", activity: "Concept learning — phonics, numbers & themes" },
  { time: "10:30 AM", activity: "Snack break & free play" },
  { time: "11:00 AM", activity: "Activity stations — art, blocks, sensory play & smart class" },
  { time: "11:40 AM", activity: "Music, movement & outdoor play" },
  { time: "12:00 PM", activity: "Goodbye circle & safe dispersal" },
];

const STEPS = [
  { title: "Fill the online admission form", text: "Takes 3 minutes — tell us about your child on our Admission page." },
  { title: "Visit the campus", text: "We call you between 9 AM – 12 PM to fix a school tour with your little one." },
  { title: "Submit documents", text: "Quick paperwork at the school office at 25A, Shamsul Huda Road." },
  { title: "Welcome aboard!", text: "Your child joins the Mini Millennials family and the fun begins." },
];

const DOCUMENTS = [
  "Child's birth certificate (photocopy)",
  "4 passport-size photos of the child",
  "Aadhaar / ID proof of both parents",
  "Address proof of parent or guardian",
  "Immunisation / vaccination record",
];

const FACILITIES = [
  "Spacious, well-equipped air-conditioned classrooms",
  "Safe and secure outdoor play area",
  "24×7 CCTV surveillance",
  "Smart board enabled learning",
];

const LEARNING_AREAS = [
  { icon: "BookOpen", title: "Language Development", text: "Phonics, vocabulary & storytelling" },
  { icon: "Hash", title: "Early Numeracy", text: "Numbers, patterns, shapes & concepts" },
  { icon: "Globe", title: "Environmental Studies", text: "Self, family, community & nature" },
  { icon: "Palette", title: "Creative Arts", text: "Music, dance, drawing & craft" },
  { icon: "Activity", title: "Physical Development", text: "Fine & gross motor skills" },
  { icon: "HeartHandshake", title: "Social & Emotional Skills", text: "Sharing, empathy & confidence" },
];

const LEARNING_ICONS = { BookOpen, Hash, Globe, Palette, Activity, HeartHandshake };

const METHODOLOGY = [
  "Play-based learning",
  "Hands-on activities",
  "Theme-based concepts",
  "Storytelling and role play",
  "Music, movement & art integration",
  "Child-centric, age-appropriate teaching",
];

const ACTIVITIES = [
  "Theme days & special days",
  "Festival celebrations",
  "Show-and-tell sessions",
  "Annual events & performances",
  "Fun learning activities",
];

const QUOTES = [
  { text: "Speak to your children as if they are the wisest, kindest, most beautiful & magical humans on earth. For what they believe is what they will become.", author: "Brooke Hampton" },
  { text: "Kids are like a mirror — what they see & hear, they do. Be a good reflection for them.", author: "On Peaceful Parenting" },
  { text: "Connect before you correct a child, and whenever possible, redirect them instead.", author: "Suzanne Tucker" },
];

const MISSION = [
  "Provide a safe, caring and stimulating environment for young children",
  "Encourage learning through play, exploration and creativity",
  "Nurture confidence, independence and positive values",
  "Build strong partnerships with parents and families",
  "Support holistic development in the early years",
];

const VALUES = [
  "Care & Compassion",
  "Curiosity & Creativity",
  "Confidence & Independence",
  "Inclusivity & Respect",
  "Joyful Learning",
];

const HABITS = [
  "Growth Mindset", "Hands-On Discovery", "Inquiry & Reflection", "Inner Confidence",
  "Social Confidence", "Creative & Critical Thinking", "Collaborative Learning",
  "Positive Communication", "Global Awareness", "Digital Literacy",
  "Peace & Harmony", "Learning Through Exploration",
];

const LEARNING_ENV = [
  "Safe, hygienic and child-friendly classrooms",
  "Bright, stimulating learning spaces",
  "Educational toys and teaching aids",
  "Activity zones for creativity and movement",
];

export default function Prospectus() {
  const { content } = useSite();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="bg-cream min-h-screen" data-testid="prospectus-page">
      <Navbar />
      <main className="pt-40 pb-24 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="bg-navy-dark rounded-3xl p-8 sm:p-14 text-center relative overflow-hidden" data-testid="prospectus-cover">
            <div
              className="absolute inset-0 opacity-[0.07] pointer-events-none"
              style={{ backgroundImage: "radial-gradient(circle, #FDE047 1px, transparent 1px)", backgroundSize: "30px 30px" }}
            />
            <p className="inline-block text-xs font-bold uppercase tracking-[0.25em] text-navy-dark bg-sprout px-4 py-1.5 rounded-full relative z-10" data-testid="prospectus-eyebrow">
              Prospectus · 2026–27
            </p>
            <h1 className="mt-6 font-display font-semibold text-4xl sm:text-5xl lg:text-6xl text-white tracking-tight leading-[1.1] relative z-10" data-testid="prospectus-title">
              A play-based<br />approach to <span className="text-sprout">learning</span>
            </h1>
            <p className="mt-4 text-white/70 text-base relative z-10">MINI MILLENNIALS — where growing minds bloom</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3 relative z-10">
              <a href="tel:+919062513155" className="flex items-center gap-2 bg-sprout text-navy-dark font-bold px-6 py-3.5 rounded-full text-sm hover:bg-white transition-colors duration-300" data-testid="prospectus-call-1">
                <Phone className="w-4 h-4" /> 90625 13155
              </a>
              <a href="tel:+919051525896" className="flex items-center gap-2 bg-sprout text-navy-dark font-bold px-6 py-3.5 rounded-full text-sm hover:bg-white transition-colors duration-300" data-testid="prospectus-call-2">
                <Phone className="w-4 h-4" /> 90515 25896
              </a>
              <Link
                to="/admission"
                className="group flex items-center gap-2 border-2 border-sprout text-sprout font-bold px-6 py-3.5 rounded-full text-sm hover:bg-sprout hover:text-navy-dark transition-colors duration-300"
                data-testid="prospectus-apply-btn"
              >
                Apply for Admission
                <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
            </div>
          </div>
        </Reveal>

        <div className="mt-8 grid md:grid-cols-3 gap-5" data-testid="prospectus-quotes">
          {QUOTES.map((q, i) => (
            <Reveal key={q.author} delay={i * 0.1}>
              <div
                className={`h-full rounded-3xl p-7 transition-all duration-500 hover:-translate-y-1.5 ${
                  i === 1 ? "bg-sprout" : "bg-navy-dark"
                } ${i % 2 === 0 ? "-rotate-1 hover:rotate-0" : "rotate-1 hover:rotate-0"}`}
                data-testid={`prospectus-quote-${i}`}
              >
                <Quote className={`w-8 h-8 ${i === 1 ? "text-navy-dark/40" : "text-sprout/40"}`} fill="currentColor" />
                <p className={`mt-4 font-display font-medium text-lg leading-snug ${i === 1 ? "text-navy-dark" : "text-white"}`}>
                  {q.text}
                </p>
                <p className={`mt-4 text-xs font-bold uppercase tracking-widest ${i === 1 ? "text-navy-dark/60" : "text-sprout"}`}>
                  — {q.author}
                </p>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal className="mt-8">
          <div className="bg-white rounded-3xl border border-slate-100 p-7 sm:p-9" data-testid="prospectus-about">
            <h2 className="font-display font-semibold text-2xl text-navy">About Us</h2>
            <p className="mt-4 text-slate-600 text-base leading-relaxed">{content?.about_intro}</p>
            <p className="mt-3 text-slate-600 text-base leading-relaxed">
              We believe that every child is unique and deserves an environment where they feel safe, valued, and
              encouraged to explore the world around them.
            </p>
          </div>
        </Reveal>

        <div className="mt-8 grid md:grid-cols-2 gap-6">
          <Reveal>
            <div className="bg-navy-dark rounded-3xl p-7 sm:p-9 h-full" data-testid="prospectus-vision">
              <div className="flex items-center gap-3 mb-5">
                <span className="w-11 h-11 rounded-2xl bg-sprout flex items-center justify-center"><Target className="w-5 h-5 text-navy-dark" /></span>
                <h2 className="font-display font-semibold text-xl text-white">Our Vision</h2>
              </div>
              <p className="text-white/75 text-sm leading-relaxed">
                To create a joyful, nurturing, and inspiring learning environment where every child's curiosity is
                celebrated, confidence is built, and growing minds bloom into lifelong learners.
              </p>
            </div>
          </Reveal>
          <Reveal delay={0.1}>
            <div className="bg-white rounded-3xl border border-slate-100 p-7 sm:p-9 h-full" data-testid="prospectus-mission">
              <div className="flex items-center gap-3 mb-5">
                <span className="w-11 h-11 rounded-2xl bg-sprout flex items-center justify-center"><Heart className="w-5 h-5 text-navy-dark" /></span>
                <h2 className="font-display font-semibold text-xl text-navy">Our Mission</h2>
              </div>
              <ul className="flex flex-col gap-2.5">
                {MISSION.map((m) => (
                  <li key={m} className="flex items-start gap-2.5 text-sm text-slate-600">
                    <Check className="w-4 h-4 mt-0.5 text-sprout-dark shrink-0" strokeWidth={3} />
                    {m}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>

        <Reveal className="mt-6">
          <div className="bg-white rounded-3xl border border-slate-100 p-7 sm:p-9" data-testid="prospectus-values">
            <div className="flex items-center gap-3 mb-5">
              <span className="w-11 h-11 rounded-2xl bg-sprout flex items-center justify-center"><Sparkles className="w-5 h-5 text-navy-dark" /></span>
              <h2 className="font-display font-semibold text-xl text-navy">Our Core Values</h2>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {VALUES.map((v) => (
                <span key={v} className="bg-navy-dark text-sprout text-xs font-bold px-4 py-2.5 rounded-full">{v}</span>
              ))}
            </div>
          </div>
        </Reveal>

        <Reveal className="mt-6">
          <div className="bg-sprout rounded-3xl p-7 sm:p-9" data-testid="prospectus-habits">
            <div className="flex items-center gap-3 mb-5">
              <span className="w-11 h-11 rounded-2xl bg-navy-dark flex items-center justify-center"><Lightbulb className="w-5 h-5 text-sprout" /></span>
              <h2 className="font-display font-semibold text-xl text-navy-dark">Habits of Mind & Milestones We Nurture</h2>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {HABITS.map((h) => (
                <span key={h} className="bg-white text-navy text-xs font-bold px-4 py-2.5 rounded-full border-2 border-navy-dark/70">{h}</span>
              ))}
            </div>
          </div>
        </Reveal>

        <Reveal className="mt-16">
          <div className="bg-white rounded-3xl border border-slate-100 p-7 sm:p-9" data-testid="prospectus-classes">
            <div className="flex items-center gap-3 mb-6">
              <span className="w-11 h-11 rounded-2xl bg-sprout flex items-center justify-center"><Baby className="w-5 h-5 text-navy-dark" /></span>
              <h2 className="font-display font-semibold text-xl text-navy">Programs Offered</h2>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              {content?.classes?.map((cls) => (
                <div key={cls.name} className="flex items-center justify-between bg-cream rounded-2xl px-5 py-4">
                  <span className="font-bold text-navy text-sm">
                    {cls.name}
                    {cls.tag && <span className="block text-[11px] font-semibold text-sprout-dark mt-0.5">{cls.tag}</span>}
                  </span>
                  <span className="bg-navy-dark text-sprout text-[11px] font-bold px-3 py-1.5 rounded-full shrink-0">{cls.age}</span>
                </div>
              ))}
            </div>
          </div>
        </Reveal>

        <div className="mt-6 grid md:grid-cols-2 gap-6">
          <Reveal>
            <div className="bg-navy-dark rounded-3xl p-7 sm:p-8 h-full" data-testid="prospectus-timings">
              <div className="flex items-center gap-3 mb-5">
                <span className="w-11 h-11 rounded-2xl bg-sprout flex items-center justify-center"><Clock className="w-5 h-5 text-navy-dark" /></span>
                <h2 className="font-display font-semibold text-xl text-white">School Timings</h2>
              </div>
              {content?.timings?.map((t) => (
                <div key={t.label} className="flex items-center justify-between border-b border-white/10 py-3.5 last:border-0">
                  <span className="text-white/75 text-sm font-semibold">{t.label}</span>
                  <span className="text-sprout font-bold text-sm">{t.time}</span>
                </div>
              ))}
              <p className="mt-4 text-white/50 text-xs">Monday to Friday · Saturdays, Sundays & public holidays closed</p>
            </div>
          </Reveal>

          <Reveal delay={0.1}>
            <div className="bg-white rounded-3xl border border-slate-100 p-7 sm:p-8 h-full" data-testid="prospectus-day">
              <div className="flex items-center gap-3 mb-5">
                <span className="w-11 h-11 rounded-2xl bg-sprout flex items-center justify-center"><Sun className="w-5 h-5 text-navy-dark" /></span>
                <h2 className="font-display font-semibold text-xl text-navy">A Day at Mini Millennials</h2>
              </div>
              <div className="flex flex-col">
                {DAY_SCHEDULE.map((d, i) => (
                  <div key={d.time} className="flex gap-4 py-2.5 border-b border-slate-100 last:border-0">
                    <span className="text-sprout-dark font-bold text-xs w-16 shrink-0 pt-0.5">{d.time}</span>
                    <span className="text-slate-600 text-sm">{d.activity}</span>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>
        </div>

        <Reveal className="mt-6">
          <div className="bg-white rounded-3xl border border-slate-100 p-7 sm:p-9" data-testid="prospectus-process">
            <div className="flex items-center gap-3 mb-6">
              <span className="w-11 h-11 rounded-2xl bg-sprout flex items-center justify-center"><ClipboardList className="w-5 h-5 text-navy-dark" /></span>
              <h2 className="font-display font-semibold text-xl text-navy">How Admission Works</h2>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {STEPS.map((s, i) => (
                <div key={s.title} className="bg-cream rounded-2xl p-5">
                  <span className="font-display font-semibold text-3xl text-sprout-dark">{String(i + 1).padStart(2, "0")}</span>
                  <h3 className="mt-2 font-bold text-navy text-sm">{s.title}</h3>
                  <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">{s.text}</p>
                </div>
              ))}
            </div>
          </div>
        </Reveal>

        <div className="mt-6 grid md:grid-cols-2 gap-6">
          <Reveal>
            <div className="bg-white rounded-3xl border border-slate-100 p-7 sm:p-8 h-full" data-testid="prospectus-documents">
              <div className="flex items-center gap-3 mb-5">
                <span className="w-11 h-11 rounded-2xl bg-sprout flex items-center justify-center"><FileText className="w-5 h-5 text-navy-dark" /></span>
                <h2 className="font-display font-semibold text-xl text-navy">Documents Required</h2>
              </div>
              <ul className="flex flex-col gap-3">
                {DOCUMENTS.map((d) => (
                  <li key={d} className="flex items-start gap-2.5 text-sm text-slate-600">
                    <Check className="w-4 h-4 mt-0.5 text-sprout-dark shrink-0" strokeWidth={3} />
                    {d}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>

          <Reveal delay={0.1}>
            <div className="bg-white rounded-3xl border border-slate-100 p-7 sm:p-8 h-full" data-testid="prospectus-facilities">
              <div className="flex items-center gap-3 mb-5">
                <span className="w-11 h-11 rounded-2xl bg-sprout flex items-center justify-center"><ShieldCheck className="w-5 h-5 text-navy-dark" /></span>
                <h2 className="font-display font-semibold text-xl text-navy">Our Facilities</h2>
              </div>
              <ul className="flex flex-col gap-3">
                {FACILITIES.map((d) => (
                  <li key={d} className="flex items-start gap-2.5 text-sm text-slate-600">
                    <Check className="w-4 h-4 mt-0.5 text-sprout-dark shrink-0" strokeWidth={3} />
                    {d}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>

        <Reveal className="mt-6">
          <div className="bg-white rounded-3xl border border-slate-100 p-7 sm:p-9" data-testid="prospectus-learning-areas">
            <div className="flex items-center gap-3 mb-6">
              <span className="w-11 h-11 rounded-2xl bg-sprout flex items-center justify-center"><BookOpen className="w-5 h-5 text-navy-dark" /></span>
              <h2 className="font-display font-semibold text-xl text-navy">Key Learning Areas</h2>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {LEARNING_AREAS.map((a, i) => {
                const Icon = LEARNING_ICONS[a.icon];
                return (
                  <div key={a.title} className="bg-cream rounded-2xl px-4 py-3.5 flex items-center gap-3.5">
                    <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${i % 2 === 1 ? "bg-navy-dark" : "bg-sprout"}`}>
                      <Icon className={`w-5 h-5 ${i % 2 === 1 ? "text-sprout" : "text-navy-dark"}`} />
                    </span>
                    <div>
                      <p className="font-bold text-navy text-sm">{a.title}</p>
                      <p className="mt-0.5 text-xs text-slate-500">{a.text}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </Reveal>

        <div className="mt-6 grid md:grid-cols-2 gap-6">
          <Reveal>
            <div className="bg-navy-dark rounded-3xl p-7 sm:p-8 h-full" data-testid="prospectus-methodology">
              <div className="flex items-center gap-3 mb-5">
                <span className="w-11 h-11 rounded-2xl bg-sprout flex items-center justify-center"><Sparkles className="w-5 h-5 text-navy-dark" /></span>
                <h2 className="font-display font-semibold text-xl text-white">Teaching Methodology</h2>
              </div>
              <ul className="flex flex-col gap-3">
                {METHODOLOGY.map((d) => (
                  <li key={d} className="flex items-start gap-2.5 text-sm text-white/75">
                    <Check className="w-4 h-4 mt-0.5 text-sprout shrink-0" strokeWidth={3} />
                    {d}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>

          <Reveal delay={0.1}>
            <div className="bg-white rounded-3xl border border-slate-100 p-7 sm:p-8 h-full" data-testid="prospectus-activities">
              <div className="flex items-center gap-3 mb-5">
                <span className="w-11 h-11 rounded-2xl bg-sprout flex items-center justify-center"><PartyPopper className="w-5 h-5 text-navy-dark" /></span>
                <h2 className="font-display font-semibold text-xl text-navy">Activities & Celebrations</h2>
              </div>
              <ul className="flex flex-col gap-3">
                {ACTIVITIES.map((d) => (
                  <li key={d} className="flex items-start gap-2.5 text-sm text-slate-600">
                    <Check className="w-4 h-4 mt-0.5 text-sprout-dark shrink-0" strokeWidth={3} />
                    {d}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>

        <Reveal className="mt-6">
          <div className="bg-white rounded-3xl border border-slate-100 p-7 sm:p-9" data-testid="prospectus-environment">
            <div className="flex items-center gap-3 mb-6">
              <span className="w-11 h-11 rounded-2xl bg-sprout flex items-center justify-center"><Home className="w-5 h-5 text-navy-dark" /></span>
              <h2 className="font-display font-semibold text-xl text-navy">Learning Environment</h2>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              {LEARNING_ENV.map((d) => (
                <div key={d} className="flex items-start gap-2.5 bg-cream rounded-2xl px-5 py-4 text-sm text-slate-600">
                  <Check className="w-4 h-4 mt-0.5 text-sprout-dark shrink-0" strokeWidth={3} />
                  {d}
                </div>
              ))}
            </div>
          </div>
        </Reveal>

        <div className="mt-6 grid md:grid-cols-2 gap-6">
          <Reveal>
            <div className="bg-navy-dark rounded-3xl p-7 sm:p-8 h-full" data-testid="prospectus-educators">
              <div className="flex items-center gap-3 mb-4">
                <span className="w-11 h-11 rounded-2xl bg-sprout flex items-center justify-center"><GraduationCap className="w-5 h-5 text-navy-dark" /></span>
                <h2 className="font-display font-semibold text-xl text-white">Our Educators</h2>
              </div>
              <p className="text-white/75 text-sm leading-relaxed">
                Our teachers are trained, caring, and passionate about early childhood education. They focus on
                understanding each child's needs and guiding them with patience, encouragement, and love.
              </p>
            </div>
          </Reveal>
          <Reveal delay={0.1}>
            <div className="bg-white rounded-3xl border border-slate-100 p-7 sm:p-8 h-full" data-testid="prospectus-partnership">
              <div className="flex items-center gap-3 mb-4">
                <span className="w-11 h-11 rounded-2xl bg-sprout flex items-center justify-center"><Users className="w-5 h-5 text-navy-dark" /></span>
                <h2 className="font-display font-semibold text-xl text-navy">Parent Partnership</h2>
              </div>
              <p className="text-slate-600 text-sm leading-relaxed">
                We believe parents are our strongest partners. Regular communication, parent-teacher meetings, events,
                and updates ensure transparency and collaboration in every child's journey.
              </p>
            </div>
          </Reveal>
        </div>

        <Reveal className="mt-6">
          <div className="bg-navy-dark rounded-3xl p-7 sm:p-9 text-center" data-testid="prospectus-fee-note">
            <h2 className="font-display font-semibold text-xl text-white">Fee Structure</h2>
            <p className="mt-3 text-white/70 text-sm max-w-xl mx-auto leading-relaxed">
              Our detailed fee structure is shared personally at the school office so we can recommend the right plan
              for your child. Call or WhatsApp us on <b className="text-sprout">90625 13155</b> or{" "}
              <b className="text-sprout">90515 25896</b> between 9:00 AM – 12:00 PM, Monday to Friday.
            </p>
            <SocialLinks prefix="prospectus" className="justify-center mt-5" />
            <Link
              to="/admission"
              className="group inline-flex items-center gap-2 mt-6 bg-sprout text-navy-dark font-bold px-7 py-3.5 rounded-full text-sm hover:bg-white transition-colors duration-300"
              data-testid="prospectus-bottom-apply-btn"
            >
              Start Admission Now
              <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          </div>
        </Reveal>
      </main>
      <Footer />
    </div>
  );
}
