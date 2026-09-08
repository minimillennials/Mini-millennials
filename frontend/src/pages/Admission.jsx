import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Baby, User, Send, CheckCircle2, Phone, Mail } from "lucide-react";
import { useSite } from "@/context/SiteContext";
import { api } from "@/lib/api";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import Reveal from "@/components/site/Reveal";
import SocialLinks from "@/components/site/SocialLinks";

const inputCls =
  "w-full rounded-xl border border-slate-200 bg-cream/60 px-4 py-3 text-sm text-navy placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sprout focus:border-sprout transition-all duration-300";

const INITIAL = {
  child_name: "",
  dob: "",
  gender: "",
  class_applying: "",
  parent_name: "",
  relation: "",
  phone: "",
  whatsapp: "",
  email: "",
  address: "",
  message: "",
};

export default function Admission() {
  const { content } = useSite();
  const [form, setForm] = useState(INITIAL);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      await api.post("/admissions", form);
      setDone(true);
      toast.success("Admission application received!");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      toast.error("Something went wrong. Please call or WhatsApp us directly.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="bg-navy-dark min-h-screen" data-testid="admission-page">
      <Navbar />
      <main className="pt-40 pb-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {done ? (
          <Reveal className="max-w-xl mx-auto text-center">
            <div className="bg-white rounded-3xl p-10 sm:p-14" data-testid="admission-success">
              <span className="w-16 h-16 rounded-full bg-sprout flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8 text-navy-dark" />
              </span>
              <h1 className="mt-6 font-display font-semibold text-2xl sm:text-3xl text-navy">Application received!</h1>
              <p className="mt-4 text-slate-600 text-sm leading-relaxed">
                Thank you for choosing Mini Millennials for <b>{form.child_name}</b>. Our office will call you between
                9:00 AM – 12:00 PM to confirm your campus visit and complete the admission.
              </p>
              <div className="mt-6 flex flex-col gap-2 text-sm font-bold text-navy">
                <span className="flex items-center justify-center gap-2"><Phone className="w-4 h-4 text-sprout-dark" /> 90625 13155 · 90515 25896</span>
                <span className="flex items-center justify-center gap-2"><Mail className="w-4 h-4 text-sprout-dark" /> minimillennials2026@gmail.com</span>
                <SocialLinks prefix="admission-success" className="justify-center mt-2" />
              </div>
            </div>
          </Reveal>
        ) : (
          <div className="grid lg:grid-cols-5 gap-12 items-start">
            <Reveal className="lg:col-span-2">
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-navy-dark bg-sprout px-3 py-1.5 rounded-full">
                Admissions Open 2026–27
              </span>
              <h1 className="mt-5 font-display font-semibold text-3xl sm:text-4xl lg:text-5xl text-white tracking-tight leading-tight">
                Register your <span className="text-sprout">little one</span> today
              </h1>
              <p className="mt-5 text-white/70 text-base leading-relaxed">
                Fill in your child's and your details below — it takes about 3 minutes. Our office will call you back
                between 9:00 AM and 12:00 PM to arrange your campus visit and complete the admission.
              </p>
              <div className="mt-8 flex flex-col gap-3">
                {["Fill this form (3 minutes)", "We call you to fix a school tour", "Submit documents at the office", "Welcome to the Mini Millennials family!"].map((s, i) => (
                  <div key={s} className="flex items-center gap-3.5" data-testid={`admission-step-${i}`}>
                    <span className="w-9 h-9 rounded-full bg-sprout text-navy-dark font-display font-semibold flex items-center justify-center shrink-0">
                      {i + 1}
                    </span>
                    <p className="text-white/80 text-sm font-semibold">{s}</p>
                  </div>
                ))}
              </div>
            </Reveal>

            <Reveal delay={0.15} className="lg:col-span-3">
              <motion.form
                onSubmit={submit}
                className="bg-white rounded-3xl p-7 sm:p-9 shadow-2xl shadow-black/40"
                data-testid="admission-form"
              >
                <div className="flex items-center gap-3 mb-5">
                  <span className="w-10 h-10 rounded-xl bg-sprout flex items-center justify-center"><Baby className="w-5 h-5 text-navy-dark" /></span>
                  <h2 className="font-display font-semibold text-lg text-navy">Ward's Details</h2>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <input required placeholder="Child's full name *" value={form.child_name} onChange={set("child_name")} className={inputCls} data-testid="admission-child-name" />
                  <div>
                    <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase tracking-wider">Date of birth</label>
                    <input required type="date" value={form.dob} onChange={set("dob")} className={inputCls} data-testid="admission-dob" />
                  </div>
                  <select required value={form.gender} onChange={set("gender")} className={inputCls} data-testid="admission-gender">
                    <option value="" disabled>Gender *</option>
                    <option value="Girl">Girl</option>
                    <option value="Boy">Boy</option>
                    <option value="Other">Other</option>
                  </select>
                  <select required value={form.class_applying} onChange={set("class_applying")} className={inputCls} data-testid="admission-class">
                    <option value="" disabled>Class applying for *</option>
                    {content?.classes?.map((cls) => (
                      <option key={cls.name} value={cls.name}>{cls.name} ({cls.age})</option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-3 mt-8 mb-5">
                  <span className="w-10 h-10 rounded-xl bg-navy-dark flex items-center justify-center"><User className="w-5 h-5 text-sprout" /></span>
                  <h2 className="font-display font-semibold text-lg text-navy">Parent's Details</h2>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <input required placeholder="Parent's full name *" value={form.parent_name} onChange={set("parent_name")} className={inputCls} data-testid="admission-parent-name" />
                  <select required value={form.relation} onChange={set("relation")} className={inputCls} data-testid="admission-relation">
                    <option value="" disabled>Relation to child *</option>
                    <option value="Mother">Mother</option>
                    <option value="Father">Father</option>
                    <option value="Guardian">Guardian</option>
                  </select>
                  <input required type="tel" placeholder="Phone number *" value={form.phone} onChange={set("phone")} className={inputCls} data-testid="admission-phone" />
                  <input type="tel" placeholder="WhatsApp number (if different)" value={form.whatsapp} onChange={set("whatsapp")} className={inputCls} data-testid="admission-whatsapp" />
                  <input required type="email" placeholder="Email address *" value={form.email} onChange={set("email")} className={`${inputCls} sm:col-span-2`} data-testid="admission-email" />
                  <textarea rows={2} placeholder="Home address" value={form.address} onChange={set("address")} className={`${inputCls} sm:col-span-2 resize-none`} data-testid="admission-address" />
                  <textarea rows={2} placeholder="Anything we should know? (allergies, questions, how you heard about us...)" value={form.message} onChange={set("message")} className={`${inputCls} sm:col-span-2 resize-none`} data-testid="admission-message" />
                </div>

                <motion.button
                  whileTap={{ scale: 0.97 }}
                  type="submit"
                  disabled={sending}
                  className="mt-7 w-full flex items-center justify-center gap-2.5 bg-navy-dark text-white font-bold py-4 rounded-full hover:bg-sprout hover:text-navy-dark transition-colors duration-300 disabled:opacity-60"
                  data-testid="admission-form-submit"
                >
                  <Send className="w-5 h-5" />
                  {sending ? "Submitting..." : "Submit Admission Application"}
                </motion.button>
                <p className="mt-3 text-center text-[11px] text-slate-400">
                  Our office responds within working hours: 9:00 AM – 12:00 PM, Mon–Fri.
                </p>
              </motion.form>
            </Reveal>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
