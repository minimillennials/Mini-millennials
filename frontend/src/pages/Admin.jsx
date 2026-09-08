import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Sprout, LogOut, LayoutDashboard, FileText, Images, Inbox, Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import { useSite } from "@/context/SiteContext";
import ContentEditor from "@/components/admin/ContentEditor";
import GalleryManager from "@/components/admin/GalleryManager";
import EnquiriesList from "@/components/admin/EnquiriesList";
import AdmissionsList from "@/components/admin/AdmissionsList";

const inputCls =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-navy placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sprout focus:border-sprout transition-all duration-300";

const TABS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "content", label: "Edit Website", icon: FileText },
  { id: "gallery", label: "Photo Gallery", icon: Images },
  { id: "enquiries", label: "Enquiries", icon: Inbox },
  { id: "admissions", label: "Admissions", icon: Sprout },
];

function Overview({ setTab }) {
  const { gallery } = useSite();
  const [stats, setStats] = useState({ total: 0, fresh: 0 });

  useEffect(() => {
    api.get("/enquiries").then((r) => {
      setStats({ total: r.data.length, fresh: r.data.filter((e) => e.status === "New").length });
    }).catch(() => {});
  }, []);

  const cards = [
    { label: "Total Enquiries", value: stats.total, tab: "enquiries", testid: "overview-total-enquiries" },
    { label: "New Enquiries", value: stats.fresh, tab: "enquiries", testid: "overview-new-enquiries" },
    { label: "Gallery Photos", value: gallery.length, tab: "gallery", testid: "overview-gallery-count" },
  ];

  return (
    <div data-testid="admin-overview">
      <h2 className="font-display font-semibold text-2xl text-navy">Welcome back!</h2>
      <p className="mt-1 text-sm text-slate-500">Everything on your website is editable — no coding needed.</p>
      <div className="mt-8 grid sm:grid-cols-3 gap-4">
        {cards.map((c) => (
          <button
            key={c.label}
            onClick={() => setTab(c.tab)}
            className="bg-white rounded-2xl border border-slate-200 p-6 text-left hover:border-sprout hover:-translate-y-1 hover:shadow-lg transition-all duration-300"
            data-testid={c.testid}
          >
            <p className="font-display font-semibold text-4xl text-navy">{c.value}</p>
            <p className="mt-1 text-xs font-bold uppercase tracking-widest text-slate-400">{c.label}</p>
          </button>
        ))}
      </div>
      <div className="mt-8 bg-navy-dark rounded-2xl p-6 text-white" data-testid="overview-tips">
        <h3 className="font-display font-semibold text-lg text-sprout">Quick tips</h3>
        <ul className="mt-3 text-sm text-white/70 space-y-2 list-disc list-inside">
          <li>Use <b className="text-white">Edit Website</b> to change your school name, phone, fees, timings and FAQs.</li>
          <li>Add classroom photos in <b className="text-white">Photo Gallery</b> — they appear on the site instantly.</li>
          <li>New parent enquiries land in <b className="text-white">Enquiries</b> — mark them Contacted or Tour Scheduled.</li>
        </ul>
      </div>
    </div>
  );
}

export default function Admin() {
  const { content } = useSite();
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState("overview");

  useEffect(() => {
    const token = localStorage.getItem("ls_token");
    if (!token) {
      setChecking(false);
      return;
    }
    api.get("/auth/me")
      .then((r) => setUser(r.data))
      .catch(() => localStorage.removeItem("ls_token"))
      .finally(() => setChecking(false));
  }, []);

  const login = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { data } = await api.post("/auth/login", { email, password });
      localStorage.setItem("ls_token", data.token);
      setUser(data.user);
      toast.success(`Welcome back, ${data.user.name}!`);
    } catch (err) {
      setError(err.response?.data?.detail || "Login failed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const logout = () => {
    localStorage.removeItem("ls_token");
    setUser(null);
    toast.success("Logged out safely");
  };

  if (checking) {
    return (
      <div className="min-h-screen bg-navy-dark flex items-center justify-center" data-testid="admin-loading">
        <Loader2 className="w-8 h-8 text-sprout animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-navy-dark flex items-center justify-center p-4" data-testid="admin-login-page">
        <motion.form
          initial={{ opacity: 0, y: 30, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          onSubmit={login}
          className="bg-white rounded-3xl p-8 sm:p-10 w-full max-w-md shadow-2xl"
        >
          <div className="flex flex-col items-center text-center gap-1 mb-2">
            <img src="/logo.png" alt="MINI MILLENNIALS logo" className="h-20 w-auto" />
            <p className="text-xs text-slate-500 font-semibold uppercase tracking-widest">Owner Login</p>
          </div>
          <p className="text-sm text-slate-500 mt-3 mb-6">Sign in to edit your website content, photos and view enquiries.</p>
          <div className="flex flex-col gap-4">
            <input type="email" required placeholder="Admin email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} data-testid="admin-login-email" />
            <input type="password" required placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls} data-testid="admin-login-password" />
          </div>
          {error && <p className="mt-4 text-sm font-semibold text-red-500" data-testid="admin-login-error">{error}</p>}
          <motion.button
            whileTap={{ scale: 0.97 }}
            type="submit"
            disabled={busy}
            className="mt-6 w-full bg-navy-dark text-white font-bold py-3.5 rounded-full hover:bg-sprout hover:text-navy-dark transition-colors duration-300 disabled:opacity-60"
            data-testid="admin-login-btn"
          >
            {busy ? "Signing in..." : "Sign In"}
          </motion.button>
          <a href="/" className="block mt-4 text-center text-xs font-bold text-slate-400 hover:text-sprout-dark transition-colors" data-testid="admin-back-to-site">
            ← Back to website
          </a>
        </motion.form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream" data-testid="admin-dashboard">
      <header className="bg-navy-dark sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
          <div className="flex items-center gap-2.5">
            <span className="bg-white rounded-xl px-2.5 py-1">
              <img src="/logo.png" alt="MINI MILLENNIALS" className="h-8 w-auto" />
            </span>
            <span className="font-display font-semibold text-white">{content?.school_name} <span className="text-sprout text-xs font-sans font-bold uppercase tracking-widest ml-1">CMS</span></span>
          </div>
          <div className="flex items-center gap-4">
            <a href="/" className="text-xs font-bold text-white/60 hover:text-sprout transition-colors hidden sm:block" data-testid="admin-view-site">View Website</a>
            <button onClick={logout} className="flex items-center gap-2 text-xs font-bold text-white/60 hover:text-sprout transition-colors" data-testid="admin-logout-btn">
              <LogOut className="w-4 h-4" /> Logout
            </button>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex gap-1 overflow-x-auto pb-0" data-testid="admin-tabs">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-bold rounded-t-xl whitespace-nowrap transition-colors duration-300 ${
                tab === t.id ? "bg-cream text-navy" : "text-white/60 hover:text-sprout"
              }`}
              data-testid={`admin-tab-${t.id}`}
            >
              <t.icon className="w-4 h-4" />
              {t.label}
            </button>
          ))}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {tab === "overview" && <Overview setTab={setTab} />}
        {tab === "content" && <ContentEditor />}
        {tab === "gallery" && <GalleryManager />}
        {tab === "enquiries" && <EnquiriesList />}
        {tab === "admissions" && <AdmissionsList />}
      </main>
    </div>
  );
}
