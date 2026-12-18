import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, ChevronDown, Phone, Mail } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { useSite } from "@/context/SiteContext";
import { scrollToId } from "@/lib/scroll";
import { useSocials } from "@/components/site/SocialLinks";

const NAV_ITEMS = [
  { label: "Home", type: "home" },
  { label: "About Us", type: "anchor", hash: "#about" },
  { label: "Prospectus", type: "route", to: "/prospectus" },
  { label: "Why Us", type: "anchor", hash: "#why-us" },
  { label: "Admission", type: "route", to: "/admission" },
  { label: "Help Center", type: "anchor", hash: "#contact" },
];

const WaSvg = ({ className = "w-4 h-4" }) => (
  <svg viewBox="0 0 448 512" fill="currentColor" className={className} aria-hidden="true">
    <path d="M380.9 97.1C339 55.1 283.2 32 223.9 32c-122.4 0-222 99.6-222 222 0 39.1 10.2 77.3 29.6 111L0 480l117.7-30.9c32.4 17.7 68.9 27 106.1 27h.1c122.3 0 224.1-99.6 224.1-222 0-59.3-25.2-115-67.1-157zm-157 341.6c-33.2 0-65.7-8.9-94-25.7l-6.7-4-69.8 18.3L72 359.2l-4.4-7c-18.5-29.4-28.2-63.3-28.2-98.2 0-101.7 82.8-184.5 184.6-184.5 49.3 0 95.6 19.2 130.4 54.1 34.8 34.9 56.2 81.2 56.1 130.5 0 101.8-84.9 184.6-186.6 184.6zm101.2-138.2c-5.5-2.8-32.8-16.2-37.9-18-5.1-1.9-8.8-2.8-12.5 2.8-3.7 5.6-14.3 18-17.6 21.8-3.2 3.7-6.5 4.2-12 1.4-32.6-16.3-54-29.1-75.5-66-5.7-9.8 5.7-9.1 16.3-30.3 1.8-3.7.9-6.9-.5-9.7-1.4-2.8-12.5-30.1-17.1-41.2-4.5-10.8-9.1-9.3-12.5-9.5-3.2-.2-6.9-.2-10.6-.2-3.7 0-9.7 1.4-14.8 6.9-5.1 5.6-19.4 19-19.4 46.3 0 27.3 19.9 53.7 22.6 57.4 2.8 3.7 39.1 59.7 94.8 83.8 35.2 15.2 49 16.5 66.6 13.9 10.7-1.6 32.8-13.4 37.4-26.4 4.6-13 4.6-24.1 3.2-26.4-1.3-2.5-5-3.9-10.5-6.6z" />
  </svg>
);

export default function Navbar() {
  const { content } = useSite();
  const navigate = useNavigate();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const contactRef = useRef(null);

  // Close the Contact Us dropdown on any click/tap outside it, or on Escape.
  useEffect(() => {
    if (!contactOpen) return undefined;
    const onPointerDown = (event) => {
      if (contactRef.current && !contactRef.current.contains(event.target)) setContactOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") setContactOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [contactOpen]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const c = content?.contact || {};
  const phones = [c.phone, c.phone2].filter(Boolean);
  const gmailLink = `https://mail.google.com/mail/?view=cm&fs=1&to=${c.email}`;
  const socials = useSocials();

  const go = (item) => {
    setOpen(false);
    setContactOpen(false);
    if (item.type === "route") {
      navigate(item.to);
      window.scrollTo(0, 0);
      return;
    }
    if (item.type === "home") {
      if (location.pathname !== "/") {
        navigate("/");
        setTimeout(() => window.scrollTo({ top: 0, behavior: "smooth" }), 500);
      } else if (window.__lenis) {
        window.__lenis.scrollTo(0);
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
      return;
    }
    if (location.pathname !== "/") {
      navigate("/");
      setTimeout(() => scrollToId(item.hash), 900);
    } else {
      scrollToId(item.hash);
    }
  };

  return (
    <motion.header
      initial={{ y: -90, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
      className={`fixed top-0 inset-x-0 z-50 transition-[background-color,box-shadow] duration-500 ${
        scrolled || location.pathname !== "/" ? "bg-navy-dark/95 backdrop-blur-md shadow-lg shadow-navy-dark/20" : "bg-transparent"
      }`}
      data-testid="site-navbar"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between py-3">
          <button onClick={() => go({ type: "home" })} className="group" data-testid="nav-logo" aria-label="Go to home">
            <img src="/logo.png" alt={`${content?.school_name || "MINI MILLENNIALS"} logo`} className="h-14 sm:h-16 w-auto drop-shadow-lg transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-2" />
          </button>
          <button className="lg:hidden text-white p-2" onClick={() => setOpen(!open)} data-testid="nav-mobile-toggle" aria-label="Toggle menu">
            {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>

          <nav className="hidden lg:flex items-center gap-5 xl:gap-7">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.label}
                onClick={() => go(item)}
                className={`text-sm font-bold transition-colors duration-300 ${
                  item.type === "home" ? "text-amber-400 hover:text-amber-300" : "text-white/75 hover:text-sprout"
                }`}
                data-testid={`nav-link-${item.label.toLowerCase().replace(/[^a-z]+/g, "-")}`}
              >
                {item.label}
              </button>
            ))}

            <div className="relative" ref={contactRef}>
              <button
                onClick={() => setContactOpen(!contactOpen)}
                className="flex items-center gap-1.5 text-sm font-bold text-white/75 hover:text-sprout transition-colors duration-300"
                data-testid="nav-contact-toggle"
              >
                Contact Us
                <motion.span animate={{ rotate: contactOpen ? 180 : 0 }} transition={{ duration: 0.3 }}>
                  <ChevronDown className="w-4 h-4" />
                </motion.span>
              </button>
              <AnimatePresence>
                {contactOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 12, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.97 }}
                    transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute right-0 top-12 w-80 bg-white rounded-2xl shadow-2xl border border-slate-100 p-3 z-50"
                    data-testid="nav-contact-bar"
                  >
                    <a href={gmailLink} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 p-3 rounded-xl hover:bg-cream transition-colors" data-testid="nav-contact-email">
                      <span className="w-10 h-10 rounded-xl bg-sprout flex items-center justify-center shrink-0">
                        <Mail className="w-5 h-5 text-navy-dark" />
                      </span>
                      <span>
                        <span className="block text-[10px] font-bold uppercase tracking-widest text-slate-400">Email · opens Gmail</span>
                        <span className="text-sm font-bold text-navy break-all">{c.email}</span>
                      </span>
                    </a>
                    {phones.map((num) => {
                      const digits = num.replace(/\D/g, "");
                      return (
                        <div key={num} className="flex items-center gap-3 p-3 rounded-xl hover:bg-cream transition-colors" data-testid={`nav-contact-phone-${digits}`}>
                          <span className="w-10 h-10 rounded-xl bg-navy-dark flex items-center justify-center shrink-0">
                            <Phone className="w-5 h-5 text-sprout" />
                          </span>
                          <span className="flex-1">
                            <span className="block text-[10px] font-bold uppercase tracking-widest text-slate-400">Call or WhatsApp</span>
                            <a href={`tel:+91${digits}`} className="text-sm font-bold text-navy hover:text-sprout-dark transition-colors">+91 {num}</a>
                          </span>
                          <a href={`https://wa.me/91${digits}`} target="_blank" rel="noopener noreferrer" className="w-8 h-8 rounded-full bg-[#25D366] text-white flex items-center justify-center hover:scale-110 transition-transform" aria-label={`WhatsApp ${num}`} data-testid={`nav-whatsapp-${digits}`}>
                            <WaSvg />
                          </a>
                        </div>
                      );
                    })}
                    {socials.map(({ key, label, handle, href, Icon, bg }) => (
                      <a key={key} href={href} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 p-3 rounded-xl hover:bg-cream transition-colors" data-testid={`nav-contact-${key}`}>
                        <span className={`w-10 h-10 rounded-xl ${bg} flex items-center justify-center shrink-0`}>
                          <Icon className="w-5 h-5 text-white" />
                        </span>
                        <span>
                          <span className="block text-[10px] font-bold uppercase tracking-widest text-slate-400">Follow us on {label}</span>
                          <span className="text-sm font-bold text-navy break-all">{handle}</span>
                        </span>
                      </a>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </nav>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="lg:hidden overflow-hidden bg-[#FEF9C3] backdrop-blur-md border-t-2 border-black/80"
            data-testid="nav-mobile-menu"
          >
            <div className="px-6 py-5 flex flex-col gap-4">
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.label}
                  onClick={() => go(item)}
                  className={`text-left font-bold transition-colors ${
                    item.type === "home" ? "text-[#B45309]" : "text-[#14532D] hover:text-[#16A34A]"
                  }`}
                  data-testid={`nav-mobile-link-${item.label.toLowerCase().replace(/[^a-z]+/g, "-")}`}
                >
                  {item.label}
                </button>
              ))}
              <div className="mt-2 bg-white rounded-2xl p-4 flex flex-col gap-3" data-testid="nav-mobile-contact">
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Contact Us</p>
                <a href={gmailLink} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2.5 text-sm font-bold text-navy break-all" data-testid="nav-mobile-email">
                  <Mail className="w-4 h-4 text-sprout-dark shrink-0" /> {c.email}
                </a>
                {phones.map((num) => {
                  const digits = num.replace(/\D/g, "");
                  return (
                    <div key={num} className="flex items-center gap-2.5" data-testid={`nav-mobile-phone-${digits}`}>
                      <Phone className="w-4 h-4 text-sprout-dark shrink-0" />
                      <a href={`tel:+91${digits}`} className="text-sm font-bold text-navy">+91 {num}</a>
                      <a href={`https://wa.me/91${digits}`} target="_blank" rel="noopener noreferrer" className="w-6 h-6 rounded-full bg-[#25D366] text-white flex items-center justify-center shrink-0" aria-label={`WhatsApp ${num}`} data-testid={`nav-mobile-whatsapp-${digits}`}>
                        <WaSvg className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  );
                })}
                {socials.map(({ key, label, handle, href, Icon, bg }) => (
                  <a key={key} href={href} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2.5 text-sm font-bold text-navy" data-testid={`nav-mobile-${key}`}>
                    <span className={`w-6 h-6 rounded-full ${bg} text-white flex items-center justify-center shrink-0`}>
                      <Icon className="w-3.5 h-3.5" />
                    </span>
                    {label} · {handle}
                  </a>
                ))}
              </div>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
