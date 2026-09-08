import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Phone, Mail, MapPin, Clock, ChevronDown, Search, Star, LifeBuoy, Share2 } from "lucide-react";
import { useSite } from "@/context/SiteContext";
import Reveal from "@/components/site/Reveal";
import SocialLinks, { useSocials } from "@/components/site/SocialLinks";

export default function Contact() {
  const { content } = useSite();
  const [openFaq, setOpenFaq] = useState(0);
  const c = content.contact || {};
  const keywords = (content.seo?.keywords || "").split(",").map((k) => k.trim()).filter(Boolean);

  const gmailLink = `https://mail.google.com/mail/?view=cm&fs=1&to=${c.email}`;
  const phones = [c.phone, c.phone2].filter(Boolean);
  const socials = useSocials();
  const cards = [
    { icon: Phone, label: "Call or WhatsApp", type: "phones", testid: "contact-card-phone" },
    { icon: Mail, label: "Email Us (opens Gmail)", value: c.email, href: gmailLink, external: true, testid: "contact-card-email" },
    { icon: MapPin, label: "Visit Us", value: c.address, testid: "contact-card-address" },
    { icon: Clock, label: "School & Office Hours", value: c.hours, testid: "contact-card-hours" },
    ...(socials.length ? [{ icon: Share2, label: "Follow Us", type: "socials", testid: "contact-card-social" }] : []),
  ];

  return (
    <section id="contact" className="py-24 sm:py-32 bg-cream" data-testid="contact-section">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal className="text-center">
          <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-navy-dark bg-amber-300 border-2 border-black/70 px-3 py-1.5 rounded-full">
            <LifeBuoy className="w-3.5 h-3.5" />
            Help Center & Contact
          </span>
          <h2 className="mt-5 font-display font-semibold text-3xl sm:text-4xl text-navy tracking-tight">
            Questions? We love them.
          </h2>
        </Reveal>

        <div className="mt-14 grid lg:grid-cols-2 gap-10">
          <div data-testid="faq-list">
            <h3 className="font-display font-semibold text-xl text-navy mb-5">Frequently asked questions</h3>
            <div className="flex flex-col gap-3">
              {content.faqs?.map((f, i) => (
                <Reveal key={f.q} delay={i * 0.06}>
                  <div
                    className={`rounded-2xl border transition-colors duration-300 overflow-hidden ${
                      openFaq === i ? "bg-navy-dark border-navy-dark" : "bg-white border-slate-200 hover:border-sprout"
                    }`}
                    data-testid={`faq-item-${i}`}
                  >
                    <button
                      onClick={() => setOpenFaq(openFaq === i ? -1 : i)}
                      className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left"
                      data-testid={`faq-toggle-${i}`}
                    >
                      <span className={`font-bold text-sm ${openFaq === i ? "text-sprout" : "text-navy"}`}>{f.q}</span>
                      <motion.span animate={{ rotate: openFaq === i ? 180 : 0 }} transition={{ duration: 0.3 }}>
                        <ChevronDown className={`w-4.5 h-4.5 w-5 h-5 shrink-0 ${openFaq === i ? "text-sprout" : "text-slate-400"}`} />
                      </motion.span>
                    </button>
                    <AnimatePresence initial={false}>
                      {openFaq === i && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                        >
                          <p className="px-5 pb-5 text-sm text-white/70 leading-relaxed" data-testid={`faq-answer-${i}`}>{f.a}</p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-6">
            <div className="grid sm:grid-cols-2 gap-4" data-testid="contact-cards">
              {cards.map((card) => {
                if (card.type === "socials") {
                  return (
                    <div key={card.label} className="bg-white rounded-2xl border border-slate-200 p-5 hover:border-sprout transition-all duration-300 sm:col-span-2" data-testid={card.testid}>
                      <div className="flex items-center gap-4">
                        <span className="w-11 h-11 rounded-2xl bg-sprout flex items-center justify-center shrink-0">
                          <Share2 className="w-5 h-5 text-navy-dark" />
                        </span>
                        <p className="text-xs font-bold uppercase tracking-widest text-slate-400">{card.label} — tap to open</p>
                      </div>
                      <SocialLinks variant="rows" prefix="contact" className="mt-3.5" />
                    </div>
                  );
                }
                if (card.type === "phones") {
                  return (
                    <div key={card.label} className="bg-white rounded-2xl border border-slate-200 p-5 hover:border-sprout transition-all duration-300" data-testid={card.testid}>
                      <div className="flex items-center gap-4">
                        <span className="w-11 h-11 rounded-2xl bg-sprout flex items-center justify-center shrink-0">
                          <Phone className="w-5 h-5 text-navy-dark" />
                        </span>
                        <p className="text-xs font-bold uppercase tracking-widest text-slate-400">{card.label}</p>
                      </div>
                      <div className="mt-3.5 flex flex-col gap-2.5">
                        {phones.map((num) => {
                          const digits = num.replace(/\D/g, "");
                          return (
                            <div key={num} className="flex items-center justify-between gap-2">
                              <span className="text-sm font-bold text-navy">+91 {num}</span>
                              <span className="flex gap-2">
                                <a href={`tel:+91${digits}`} className="w-8 h-8 rounded-full bg-navy-dark text-sprout flex items-center justify-center hover:scale-110 transition-transform" data-testid={`contact-call-${digits}`} aria-label={`Call ${num}`}>
                                  <Phone className="w-3.5 h-3.5" />
                                </a>
                                <a href={`https://wa.me/91${digits}`} target="_blank" rel="noopener noreferrer" className="w-8 h-8 rounded-full bg-[#25D366] text-white flex items-center justify-center hover:scale-110 transition-transform" data-testid={`contact-whatsapp-${digits}`} aria-label={`WhatsApp ${num}`}>
                                  <svg viewBox="0 0 448 512" fill="currentColor" className="w-4 h-4" aria-hidden="true"><path d="M380.9 97.1C339 55.1 283.2 32 223.9 32c-122.4 0-222 99.6-222 222 0 39.1 10.2 77.3 29.6 111L0 480l117.7-30.9c32.4 17.7 68.9 27 106.1 27h.1c122.3 0 224.1-99.6 224.1-222 0-59.3-25.2-115-67.1-157zm-157 341.6c-33.2 0-65.7-8.9-94-25.7l-6.7-4-69.8 18.3L72 359.2l-4.4-7c-18.5-29.4-28.2-63.3-28.2-98.2 0-101.7 82.8-184.5 184.6-184.5 49.3 0 95.6 19.2 130.4 54.1 34.8 34.9 56.2 81.2 56.1 130.5 0 101.8-84.9 184.6-186.6 184.6zm101.2-138.2c-5.5-2.8-32.8-16.2-37.9-18-5.1-1.9-8.8-2.8-12.5 2.8-3.7 5.6-14.3 18-17.6 21.8-3.2 3.7-6.5 4.2-12 1.4-32.6-16.3-54-29.1-75.5-66-5.7-9.8 5.7-9.1 16.3-30.3 1.8-3.7.9-6.9-.5-9.7-1.4-2.8-12.5-30.1-17.1-41.2-4.5-10.8-9.1-9.3-12.5-9.5-3.2-.2-6.9-.2-10.6-.2-3.7 0-9.7 1.4-14.8 6.9-5.1 5.6-19.4 19-19.4 46.3 0 27.3 19.9 53.7 22.6 57.4 2.8 3.7 39.1 59.7 94.8 83.8 35.2 15.2 49 16.5 66.6 13.9 10.7-1.6 32.8-13.4 37.4-26.4 4.6-13 4.6-24.1 3.2-26.4-1.3-2.5-5-3.9-10.5-6.6z"/></svg>
                                </a>
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                }
                const Inner = (
                  <>
                    <span className="w-11 h-11 rounded-2xl bg-sprout flex items-center justify-center transition-transform duration-300 group-hover:rotate-12">
                      <card.icon className="w-5 h-5 text-navy-dark" />
                    </span>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-widest text-slate-400">{card.label}</p>
                      <p className="mt-1 text-sm font-bold text-navy leading-snug break-all">{card.value}</p>
                    </div>
                  </>
                );
                return card.href ? (
                  <a key={card.label} href={card.href} target={card.external ? "_blank" : undefined} rel="noopener noreferrer" className="group flex items-start gap-4 bg-white rounded-2xl border border-slate-200 p-5 hover:border-sprout hover:-translate-y-1 hover:shadow-lg transition-all duration-400" data-testid={card.testid}>
                    {Inner}
                  </a>
                ) : (
                  <div key={card.label} className="group flex items-start gap-4 bg-white rounded-2xl border border-slate-200 p-5 hover:border-sprout transition-all duration-400" data-testid={card.testid}>
                    {Inner}
                  </div>
                );
              })}
            </div>

            {c.map_url && (
              <Reveal delay={0.1}>
                <div className="rounded-3xl overflow-hidden border border-slate-200 shadow-sm h-56" data-testid="contact-map">
                  <iframe title="School location map" src={c.map_url} className="w-full h-full border-0" loading="lazy" />
                </div>
              </Reveal>
            )}

            <Reveal delay={0.15}>
              <div className="bg-white rounded-3xl border border-slate-200 p-6" data-testid="google-search-preview">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-400 mb-4">
                  <Search className="w-4 h-4 text-sprout-dark" />
                  Find us on Google
                </div>
                <p className="text-xs text-slate-500">minimillennials.in <span className="text-slate-300">› admissions</span></p>
                <p className="mt-1 text-lg text-[#1a0dab] font-medium leading-snug hover:underline cursor-pointer" data-testid="seo-preview-title">
                  {content.seo?.title}
                </p>
                <div className="mt-1 flex items-center gap-1.5">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-3.5 h-3.5 text-amber-400" fill="currentColor" />
                  ))}
                  <span className="text-xs text-slate-500 font-semibold ml-1">4.9 · 120+ parent reviews</span>
                </div>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed" data-testid="seo-preview-description">{content.seo?.description}</p>
                <div className="mt-4 flex flex-wrap gap-2" data-testid="seo-keywords">
                  {keywords.map((k) => (
                    <span key={k} className="bg-cream border border-slate-200 rounded-full px-3 py-1 text-[11px] font-semibold text-slate-600">
                      {k}
                    </span>
                  ))}
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
