import { Sparkles } from "lucide-react";

const ITEMS = [
  "Admissions Open 2026–27",
  "Play-Based Learning",
  "Safe & Caring Daycare",
  "STEAM Activities",
  "1:8 Teacher Ratio",
  "Toddler to Kindergarten",
  "Fresh In-House Meals",
  "Daily Photo Updates",
];

export default function Marquee() {
  const row = [...ITEMS, ...ITEMS];
  return (
    <div className="relative z-20 -my-7 rotate-[-1.5deg] scale-[1.02]" data-testid="marquee-band">
      <div className="bg-sprout border-y-4 border-black py-4 overflow-hidden">
        <div className="marquee-track flex w-max items-center gap-8 pr-8">
          {row.map((item, i) => (
            <span key={i} className="flex items-center gap-8 whitespace-nowrap">
              <span className="font-display font-semibold text-navy-dark text-lg tracking-wide">{item}</span>
              <Sparkles className="w-5 h-5 text-navy-dark shrink-0" />
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
