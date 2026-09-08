import { Sprout, Phone, Mail, MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import { useSite } from "@/context/SiteContext";
import { scrollToId } from "@/lib/scroll";
import SocialLinks, { useSocials } from "@/components/site/SocialLinks";

export default function Footer() {
  const { content } = useSite();
  const c = content?.contact || {};
  const socials = useSocials();

  return (
    <footer className="bg-navy-dark pt-20 pb-8 relative overflow-hidden" data-testid="site-footer">
      <div className="absolute inset-0 opacity-[0.04] pointer-events-none"
        style={{ backgroundImage: "radial-gradient(circle, #FDE047 1px, transparent 1px)", backgroundSize: "28px 28px" }}
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid md:grid-cols-3 gap-12">
          <div>
            <div className="flex items-center">
              <img src="/logo.png" alt={`${content?.school_name || "MINI MILLENNIALS"} logo`} className="h-20 w-auto drop-shadow-lg" />
            </div>
            <p className="mt-4 text-sm text-white/55 leading-relaxed max-w-xs">
              {content?.tagline || "Preschool & Daycare Activity Centre"}. Nurturing curious minds since {content?.established || "2026"} with play, purpose and a whole lot of love.
            </p>
            {socials.length > 0 && (
              <div className="mt-6">
                <p className="text-sprout text-xs font-bold uppercase tracking-[0.2em] mb-3">Follow Us</p>
                <SocialLinks prefix="footer" />
              </div>
            )}
          </div>

          <div>
            <h4 className="text-sprout text-xs font-bold uppercase tracking-[0.2em] mb-5">Explore</h4>
            <div className="flex flex-col gap-3">
              {[
                { label: "About Us", hash: "#about" },
                { label: "Age Groups", hash: "#classes" },
                { label: "Why Us", hash: "#why-us" },
                { label: "Classrooms & Gallery", hash: "#classrooms" },
                { label: "Help Center & FAQ", hash: "#contact" },
              ].map((l) => (
                <button
                  key={l.hash}
                  onClick={() => scrollToId(l.hash)}
                  className="text-left text-sm text-white/60 hover:text-sprout transition-colors duration-300 w-fit"
                  data-testid={`footer-link-${l.label.toLowerCase().replace(/[^a-z]+/g, "-")}`}
                >
                  {l.label}
                </button>
              ))}
              <Link to="/prospectus" className="text-left text-sm text-white/60 hover:text-sprout transition-colors duration-300 w-fit" data-testid="footer-link-prospectus">
                Prospectus
              </Link>
              <Link to="/admission" className="text-left text-sm text-white/60 hover:text-sprout transition-colors duration-300 w-fit" data-testid="footer-link-admission">
                Admission
              </Link>
            </div>
          </div>

          <div>
            <h4 className="text-sprout text-xs font-bold uppercase tracking-[0.2em] mb-5">Reach Us</h4>
            <div className="flex flex-col gap-3.5 text-sm text-white/60">
              {[c.phone, c.phone2].filter(Boolean).map((num) => {
                const digits = num.replace(/\D/g, "");
                return (
                  <div key={num} className="flex items-center gap-3" data-testid={`footer-phone-${digits}`}>
                    <Phone className="w-4 h-4 text-sprout shrink-0" />
                    <a href={`tel:+91${digits}`} className="hover:text-sprout transition-colors">+91 {num}</a>
                    <a
                      href={`https://wa.me/91${digits}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-6 h-6 rounded-full bg-[#25D366] text-white flex items-center justify-center hover:scale-110 transition-transform"
                      aria-label={`WhatsApp ${num}`}
                      data-testid={`footer-whatsapp-${digits}`}
                    >
                      <svg viewBox="0 0 448 512" fill="currentColor" className="w-3.5 h-3.5" aria-hidden="true"><path d="M380.9 97.1C339 55.1 283.2 32 223.9 32c-122.4 0-222 99.6-222 222 0 39.1 10.2 77.3 29.6 111L0 480l117.7-30.9c32.4 17.7 68.9 27 106.1 27h.1c122.3 0 224.1-99.6 224.1-222 0-59.3-25.2-115-67.1-157zm-157 341.6c-33.2 0-65.7-8.9-94-25.7l-6.7-4-69.8 18.3L72 359.2l-4.4-7c-18.5-29.4-28.2-63.3-28.2-98.2 0-101.7 82.8-184.5 184.6-184.5 49.3 0 95.6 19.2 130.4 54.1 34.8 34.9 56.2 81.2 56.1 130.5 0 101.8-84.9 184.6-186.6 184.6zm101.2-138.2c-5.5-2.8-32.8-16.2-37.9-18-5.1-1.9-8.8-2.8-12.5 2.8-3.7 5.6-14.3 18-17.6 21.8-3.2 3.7-6.5 4.2-12 1.4-32.6-16.3-54-29.1-75.5-66-5.7-9.8 5.7-9.1 16.3-30.3 1.8-3.7.9-6.9-.5-9.7-1.4-2.8-12.5-30.1-17.1-41.2-4.5-10.8-9.1-9.3-12.5-9.5-3.2-.2-6.9-.2-10.6-.2-3.7 0-9.7 1.4-14.8 6.9-5.1 5.6-19.4 19-19.4 46.3 0 27.3 19.9 53.7 22.6 57.4 2.8 3.7 39.1 59.7 94.8 83.8 35.2 15.2 49 16.5 66.6 13.9 10.7-1.6 32.8-13.4 37.4-26.4 4.6-13 4.6-24.1 3.2-26.4-1.3-2.5-5-3.9-10.5-6.6z"/></svg>
                    </a>
                  </div>
                );
              })}
              <a
                href={`https://mail.google.com/mail/?view=cm&fs=1&to=${c.email}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 hover:text-sprout transition-colors"
                data-testid="footer-email"
              >
                <Mail className="w-4 h-4 text-sprout shrink-0" /> {c.email}
              </a>
              <p className="flex items-start gap-3" data-testid="footer-address">
                <MapPin className="w-4 h-4 text-sprout shrink-0 mt-0.5" /> {c.address}
              </p>
              {socials.map(({ key, label, handle, href, Icon }) => (
                <a key={key} href={href} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 hover:text-sprout transition-colors" data-testid={`footer-reach-${key}`}>
                  <Icon className="w-4 h-4 text-sprout shrink-0" /> {label} · {handle}
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-14 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-white/40">
            © {new Date().getFullYear()} {content?.school_name || "MINI MILLENNIALS"}. Made with love for little learners.
          </p>
          <Link to="/admin" className="text-xs font-bold text-white/40 hover:text-sprout transition-colors" data-testid="footer-admin-link">
            Owner Login
          </Link>
        </div>
      </div>
    </footer>
  );
}
