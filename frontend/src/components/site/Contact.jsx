import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Phone, Mail, MapPin, Clock, ChevronDown, Search, Star, LifeBuoy, Share2, Send, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { useSite } from "@/context/SiteContext";
import { api } from "@/lib/api";
import Reveal from "@/components/site/Reveal";
import SocialLinks, { useSocials } from "@/components/site/SocialLinks";

const INITIAL_ENQUIRY = {
  parent_name: "",
  child_name: "",
  child_age: "",
  phone: "",
  email: "",
  program: "",
  preferred_timing: "",
  visit_date: "",
  message: "",
};

const inputCls =
  "w-full rounded-xl border border-slate-200 bg-cream/60 px-4 py-3 text-sm text-navy placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sprout focus:border-sprout transition-all duration-300";

export default function Contact() {
  const { content } = useSite();
  const [openFaq, setOpenFaq] = useState(0);
  const [enquiry, setEnquiry] = useState(INITIAL_ENQUIRY);
  const [sending, setSending] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const c = content.contact || {};
  const keywords = (content.seo?.keywords || "").split(",").map((k) => k.trim()).filter(Boolean);

  const gmailLink = `https://mail.google.com/mail/?view=cm&fs=1&to=${c.email}`;
  const phones = [c.phone, c.phone2].filter(Boolean);
  const socials = useSocials();
  const updateEnquiry = (key) => (event) => {
    setEnquiry((current) => ({ ...current, [key]: event.target.value }));
  };

  const submitEnquiry = async (event) => {
    event.preventDefault();
    const payload = {
      ...enquiry,
      parent_name: enquiry.parent_name.trim(),
      child_name: enquiry.child_name.trim(),
      child_age: enquiry.child_age.trim(),
      phone: enquiry.phone.trim(),
      email: enquiry.email.trim(),
      program: enquiry.program.trim(),
      preferred_timing: enquiry.preferred_timing.trim(),
      visit_date: enquiry.visit_date.trim(),
      message: enquiry.message.trim(),
    };

    const requiredFields = [payload.parent_name, payload.child_name, payload.child_age, payload.phone, payload.email];
    if (requiredFields.some((value) => !value)) {
      toast.error("Please complete all required fields.");
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(payload.email)) {
      toast.error("Please enter a valid email address.");
      return;
    }
    if (!/^\+?[\d\s().-]{7,20}$/.test(payload.phone)) {
      toast.error("Please enter a valid phone number.");
      return;
    }

    setSending(true);
    try {
      await api.post("/enquiries", payload);
      setEnquiry(INITIAL_ENQUIRY);
      setSubmitted(true);
      toast.success("Your enquiry has been received!");
    } catch (error) {
      toast.error("We could not send your enquiry. Please try again or call us directly.");
    } finally {
      setSending(false);
    }
  };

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

        <div className="mt-14 grid gap-10 lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:gap-y-0">
          <div className="lg:col-start-1 lg:row-start-1" data-testid="faq-list">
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

          <div className="flex flex-col gap-6 lg:col-start-2 lg:row-start-1 lg:row-span-2">
            {submitted ? (
              <div className="bg-navy-dark rounded-3xl p-8 text-center" data-testid="enquiry-success">
                <span className="w-14 h-14 rounded-full bg-sprout flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-7 h-7 text-navy-dark" />
                </span>
                <h3 className="mt-5 font-display font-semibold text-2xl text-white">Enquiry received!</h3>
                <p className="mt-3 text-sm leading-relaxed text-white/70">Thank you for reaching out. Our office will get back to you during school hours.</p>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="mt-6 rounded-full bg-sprout px-5 py-2.5 text-sm font-bold text-navy-dark hover:bg-white transition-colors"
                  data-testid="enquiry-send-another"
                >
                  Send another enquiry
                </button>
              </div>
            ) : (
              <form onSubmit={submitEnquiry} className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8" data-testid="enquiry-form">
                <div className="flex items-center gap-3 mb-5">
                  <span className="w-10 h-10 rounded-xl bg-sprout flex items-center justify-center"><Send className="w-5 h-5 text-navy-dark" /></span>
                  <div>
                    <h3 className="font-display font-semibold text-xl text-navy">Send an enquiry</h3>
                    <p className="text-xs text-slate-500">We will get back to you during office hours.</p>
                  </div>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <input required value={enquiry.parent_name} onChange={updateEnquiry("parent_name")} placeholder="Parent's name *" className={inputCls} data-testid="enquiry-parent-name" />
                  <input required value={enquiry.child_name} onChange={updateEnquiry("child_name")} placeholder="Child's name *" className={inputCls} data-testid="enquiry-child-name" />
                  <input required value={enquiry.child_age} onChange={updateEnquiry("child_age")} placeholder="Child's age *" className={inputCls} data-testid="enquiry-child-age" />
                  <input required type="tel" value={enquiry.phone} onChange={updateEnquiry("phone")} placeholder="Phone number *" className={inputCls} data-testid="enquiry-phone" />
                  <input required type="email" value={enquiry.email} onChange={updateEnquiry("email")} placeholder="Email address *" className={`${inputCls} sm:col-span-2`} data-testid="enquiry-email" />
                  <input value={enquiry.program} onChange={updateEnquiry("program")} placeholder="Program interested in" className={inputCls} data-testid="enquiry-program" />
                  <input value={enquiry.preferred_timing} onChange={updateEnquiry("preferred_timing")} placeholder="Preferred timing" className={inputCls} data-testid="enquiry-preferred-timing" />
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase tracking-wider">Preferred visit date</label>
                    <input type="date" value={enquiry.visit_date} onChange={updateEnquiry("visit_date")} className={inputCls} data-testid="enquiry-visit-date" />
                  </div>
                  <textarea rows={3} value={enquiry.message} onChange={updateEnquiry("message")} placeholder="Your question or message" maxLength={1000} className={`${inputCls} sm:col-span-2 resize-none`} data-testid="enquiry-message" />
                </div>
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  type="submit"
                  disabled={sending}
                  className="mt-6 w-full flex items-center justify-center gap-2.5 bg-navy-dark text-white font-bold py-3.5 rounded-full hover:bg-sprout hover:text-navy-dark transition-colors duration-300 disabled:opacity-60"
                  data-testid="enquiry-submit"
                >
                  <Send className="w-4 h-4" />
                  {sending ? "Sending..." : "Send enquiry"}
                </motion.button>
              </form>
            )}

            <div className="grid sm:grid-cols-2 gap-4" data-testid="contact-cards">
              {cards.map((card) => {
                if (card.type === "socials") {
                  return (
                    <div key={card.label} className="bg-white rounded-2xl border border-slate-200 p-5 hover:border-sprout transition-all duration-300 sm:col-span-2" data-testid={card.testid}>
                      <div className="flex items-center gap-4">
                        <span className="w-11 h-11 shrink-0 aspect-square rounded-2xl bg-sprout flex items-center justify-center">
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
                        <span className="w-11 h-11 shrink-0 aspect-square rounded-2xl bg-sprout flex items-center justify-center">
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
                    <span className="w-11 h-11 shrink-0 aspect-square rounded-2xl bg-sprout flex items-center justify-center transition-transform duration-300 group-hover:rotate-12">
                      <card.icon className="w-5 h-5 text-navy-dark" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold uppercase tracking-widest text-slate-400">{card.label}</p>
                      <p className="mt-1 text-sm font-bold text-navy leading-snug break-words">
                        {String(card.value ?? "").split("@").map((part, i) => (i ? <span key={i}>@<wbr />{part}</span> : part))}
                      </p>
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

          </div>
          <div className="flex flex-col gap-6 lg:col-start-1 lg:row-start-2 lg:mt-8" data-testid="contact-left-extras">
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
