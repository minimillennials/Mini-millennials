import { Instagram, Facebook } from "lucide-react";
import { useSite } from "@/context/SiteContext";

const clean = (v) => (v || "").trim().replace(/^@/, "").replace(/^https?:\/\/(www\.)?(instagram|facebook)\.com\//i, "").replace(/\/$/, "");

export const useSocials = () => {
  const { content } = useSite();
  const c = content?.contact || {};
  const ig = clean(c.instagram);
  const fb = clean(c.facebook);
  return [
    ig && { key: "instagram", label: "Instagram", handle: `@${ig}`, href: `https://instagram.com/${ig}`, Icon: Instagram, bg: "bg-[#E1306C]" },
    fb && { key: "facebook", label: "Facebook", handle: fb, href: `https://facebook.com/${fb}`, Icon: Facebook, bg: "bg-[#1877F2]" },
  ].filter(Boolean);
};

export default function SocialLinks({ variant = "icons", prefix = "social", className = "" }) {
  const socials = useSocials();
  if (!socials.length) return null;

  if (variant === "rows") {
    return (
      <div className={`flex flex-col gap-2.5 ${className}`} data-testid={`${prefix}-social-links`}>
        {socials.map(({ key, label, handle, href, Icon, bg }) => (
          <a key={key} href={href} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2.5 text-sm font-bold text-navy group" data-testid={`${prefix}-${key}`} aria-label={`${label} ${handle}`}>
            <span className={`w-6 h-6 rounded-full ${bg} text-white flex items-center justify-center shrink-0 transition-transform group-hover:scale-110`}>
              <Icon className="w-3.5 h-3.5" />
            </span>
            <span className="break-all">{label} · {handle}</span>
          </a>
        ))}
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-2.5 ${className}`} data-testid={`${prefix}-social-links`}>
      {socials.map(({ key, label, handle, href, Icon, bg }) => (
        <a key={key} href={href} target="_blank" rel="noopener noreferrer" className={`w-9 h-9 rounded-full ${bg} text-white flex items-center justify-center hover:scale-110 transition-transform`} data-testid={`${prefix}-${key}`} aria-label={`${label} ${handle}`} title={`${label} ${handle}`}>
          <Icon className="w-4 h-4" />
        </a>
      ))}
    </div>
  );
}
