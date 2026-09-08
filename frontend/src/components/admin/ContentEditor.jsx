import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus, Trash2, Save, Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import { useSite } from "@/context/SiteContext";

const inputCls =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-navy placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sprout focus:border-sprout transition-all duration-300";

const Field = ({ label, value, onChange, textarea, placeholder, testid }) => (
  <div>
    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">{label}</label>
    {textarea ? (
      <textarea rows={3} value={value || ""} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={`${inputCls} resize-none`} data-testid={testid} />
    ) : (
      <input value={value || ""} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={inputCls} data-testid={testid} />
    )}
  </div>
);

const LIST_SCHEMAS = {
  stats: {
    title: "Hero Stats",
    fields: [
      { key: "value", label: "Value", placeholder: "1:8" },
      { key: "label", label: "Label", placeholder: "Teacher–Child Ratio" },
    ],
    makeNew: () => ({ value: "", label: "" }),
  },
  chapters: {
    title: "About Chapters",
    fields: [
      { key: "title", label: "Chapter Title" },
      { key: "text", label: "Chapter Text", textarea: true },
    ],
    makeNew: () => ({ title: "", text: "" }),
  },
  fees: {
    title: "Fee Plans",
    fields: [
      { key: "name", label: "Program Name", placeholder: "Nursery" },
      { key: "age", label: "Age Group", placeholder: "2.5 – 3.5 yrs" },
      { key: "price", label: "Price", placeholder: "₹3,200" },
      { key: "period", label: "Period", placeholder: "/month" },
      { key: "features", label: "Features (comma separated)", textarea: true, csv: true },
    ],
    makeNew: () => ({ name: "", age: "", price: "", period: "/month", popular: false, features: [] }),
    checkbox: { key: "popular", label: "Highlight as Most Loved" },
  },
  timings: {
    title: "Timings",
    fields: [
      { key: "label", label: "Slot Name", placeholder: "Morning Preschool" },
      { key: "time", label: "Time", placeholder: "9:00 AM – 12:30 PM" },
    ],
    makeNew: () => ({ label: "", time: "" }),
  },
  faqs: {
    title: "FAQs (Help Center)",
    fields: [
      { key: "q", label: "Question" },
      { key: "a", label: "Answer", textarea: true },
    ],
    makeNew: () => ({ q: "", a: "" }),
  },
};

function ListEditor({ listKey, items, onChange }) {
  const schema = LIST_SCHEMAS[listKey];
  const update = (i, key, val) => {
    const next = items.map((item, idx) => (idx === i ? { ...item, [key]: val } : item));
    onChange(next);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6" data-testid={`editor-list-${listKey}`}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-display font-semibold text-lg text-navy">{schema.title}</h3>
        <button
          onClick={() => onChange([...items, schema.makeNew()])}
          className="flex items-center gap-1.5 bg-sprout text-navy-dark text-xs font-bold px-3.5 py-2 rounded-full hover:bg-navy-dark hover:text-white transition-colors duration-300"
          data-testid={`editor-add-${listKey}`}
        >
          <Plus className="w-3.5 h-3.5" /> Add
        </button>
      </div>
      <div className="flex flex-col gap-4">
        {items.map((item, i) => (
          <div key={i} className="relative bg-cream rounded-xl p-4 grid sm:grid-cols-2 gap-3">
            <button
              onClick={() => onChange(items.filter((_, idx) => idx !== i))}
              className="absolute -top-2.5 -right-2.5 w-7 h-7 rounded-full bg-red-500 text-white flex items-center justify-center hover:scale-110 transition-transform"
              data-testid={`editor-remove-${listKey}-${i}`}
              aria-label="Remove"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
            {schema.fields.map((f) => (
              <Field
                key={f.key}
                label={f.label}
                placeholder={f.placeholder}
                textarea={f.textarea}
                value={f.csv ? (item[f.key] || []).join(", ") : item[f.key]}
                onChange={(val) => update(i, f.key, f.csv ? val.split(",").map((s) => s.trim()).filter(Boolean) : val)}
                testid={`editor-${listKey}-${f.key}-${i}`}
              />
            ))}
            {schema.checkbox && (
              <label className="flex items-center gap-2 text-sm font-semibold text-navy">
                <input
                  type="checkbox"
                  checked={!!item[schema.checkbox.key]}
                  onChange={(e) => update(i, schema.checkbox.key, e.target.checked)}
                  className="w-4 h-4 accent-yellow-400"
                  data-testid={`editor-${listKey}-popular-${i}`}
                />
                {schema.checkbox.label}
              </label>
            )}
          </div>
        ))}
        {items.length === 0 && <p className="text-sm text-slate-400 text-center py-4">No items yet — click Add.</p>}
      </div>
    </div>
  );
}

export default function ContentEditor() {
  const { content, refresh } = useSite();
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (content) setForm(JSON.parse(JSON.stringify(content)));
  }, [content]);

  if (!form) {
    return (
      <div className="flex justify-center py-20" data-testid="editor-loading">
        <Loader2 className="w-8 h-8 text-sprout-dark animate-spin" />
      </div>
    );
  }

  const set = (key) => (val) => setForm({ ...form, [key]: val });
  const setNested = (group, key) => (val) => setForm({ ...form, [group]: { ...form[group], [key]: val } });

  const save = async () => {
    setSaving(true);
    try {
      const { key, ...payload } = form;
      await api.put("/content", payload);
      await refresh();
      toast.success("Website updated! Changes are live now.");
    } catch (e) {
      toast.error("Could not save. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 pb-24" data-testid="content-editor">
      <div className="bg-white rounded-2xl border border-slate-200 p-6">
        <h3 className="font-display font-semibold text-lg text-navy mb-4">School Identity</h3>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="School Name" value={form.school_name} onChange={set("school_name")} testid="editor-school-name" />
          <Field label="Tagline" value={form.tagline} onChange={set("tagline")} testid="editor-tagline" />
          <Field label="Hero Line 1" value={form.hero_line1} onChange={set("hero_line1")} testid="editor-hero-line1" />
          <Field label="Hero Line 2 (highlighted)" value={form.hero_line2} onChange={set("hero_line2")} testid="editor-hero-line2" />
          <Field label="Hero Line 3" value={form.hero_line3} onChange={set("hero_line3")} testid="editor-hero-line3" />
          <Field label="Admissions Badge Note" value={form.admissions_note} onChange={set("admissions_note")} testid="editor-admissions-note" />
          <Field label="Hero Subtitle" value={form.hero_subtitle} onChange={set("hero_subtitle")} textarea testid="editor-hero-subtitle" />
          <Field label="Hero Image URL" value={form.hero_image} onChange={set("hero_image")} testid="editor-hero-image" />
          <Field label="Established Year" value={form.established} onChange={set("established")} testid="editor-established" />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6">
        <h3 className="font-display font-semibold text-lg text-navy mb-4">About & Founder</h3>
        <div className="grid gap-4">
          <Field label="About Intro" value={form.about_intro} onChange={set("about_intro")} textarea testid="editor-about-intro" />
          <Field label="Founder's Note" value={form.founder_note} onChange={set("founder_note")} textarea testid="editor-founder-note" />
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Founder Name" value={form.founder_name} onChange={set("founder_name")} testid="editor-founder-name" />
            <Field label="Founder Role" value={form.founder_role} onChange={set("founder_role")} testid="editor-founder-role" />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6">
        <h3 className="font-display font-semibold text-lg text-navy mb-4">Contact Details</h3>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Phone" value={form.contact?.phone} onChange={setNested("contact", "phone")} testid="editor-contact-phone" />
          <Field label="Email" value={form.contact?.email} onChange={setNested("contact", "email")} testid="editor-contact-email" />
          <Field label="Address" value={form.contact?.address} onChange={setNested("contact", "address")} testid="editor-contact-address" />
          <Field label="Open Hours" value={form.contact?.hours} onChange={setNested("contact", "hours")} testid="editor-contact-hours" />
          <Field label="Google Maps Embed URL" value={form.contact?.map_url} onChange={setNested("contact", "map_url")} testid="editor-contact-map" placeholder="https://www.google.com/maps?q=...&output=embed" />
          <Field label="Instagram Username" value={form.contact?.instagram} onChange={setNested("contact", "instagram")} testid="editor-contact-instagram" placeholder="mini._millennials" />
          <Field label="Facebook Username" value={form.contact?.facebook} onChange={setNested("contact", "facebook")} testid="editor-contact-facebook" placeholder="mini.millennials1" />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6">
        <h3 className="font-display font-semibold text-lg text-navy mb-4">Google Search (SEO)</h3>
        <div className="grid gap-4">
          <Field label="Search Title" value={form.seo?.title} onChange={setNested("seo", "title")} testid="editor-seo-title" />
          <Field label="Search Description" value={form.seo?.description} onChange={setNested("seo", "description")} textarea testid="editor-seo-description" />
          <Field label="Keywords (comma separated)" value={form.seo?.keywords} onChange={setNested("seo", "keywords")} testid="editor-seo-keywords" />
        </div>
      </div>

      <ListEditor listKey="stats" items={form.stats || []} onChange={set("stats")} />
      <ListEditor listKey="chapters" items={form.chapters || []} onChange={set("chapters")} />
      <ListEditor listKey="fees" items={form.fees || []} onChange={set("fees")} />
      <ListEditor listKey="timings" items={form.timings || []} onChange={set("timings")} />
      <ListEditor listKey="faqs" items={form.faqs || []} onChange={set("faqs")} />

      <div className="fixed bottom-5 right-5 z-40">
        <button
          onClick={save}
          disabled={saving}
          className="flex items-center gap-2.5 bg-navy-dark text-white font-bold px-7 py-4 rounded-full shadow-2xl hover:bg-sprout hover:text-navy-dark transition-colors duration-300 disabled:opacity-60"
          data-testid="editor-save-btn"
        >
          {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
          {saving ? "Saving..." : "Save & Publish"}
        </button>
      </div>
    </div>
  );
}
