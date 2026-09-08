import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Trash2, Phone, Mail, Loader2, Baby } from "lucide-react";
import { api } from "@/lib/api";

const STATUSES = ["New", "Contacted", "Visit Scheduled", "Admitted"];

const statusCls = {
  New: "bg-sprout text-navy-dark",
  Contacted: "bg-sky-100 text-sky-700",
  "Visit Scheduled": "bg-amber-100 text-amber-700",
  Admitted: "bg-navy-dark text-sprout",
};

export default function AdmissionsList() {
  const [admissions, setAdmissions] = useState(null);

  const load = () => {
    api.get("/admissions")
      .then((r) => setAdmissions(r.data))
      .catch(() => toast.error("Could not load admission applications"));
  };

  useEffect(load, []);

  const setStatus = async (id, status) => {
    try {
      await api.patch(`/admissions/${id}`, { status });
      setAdmissions((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
      toast.success(`Marked as ${status}`);
    } catch (e) {
      toast.error("Could not update status");
    }
  };

  const remove = async (id) => {
    if (!window.confirm("Delete this application permanently?")) return;
    try {
      await api.delete(`/admissions/${id}`);
      setAdmissions((prev) => prev.filter((a) => a.id !== id));
      toast.success("Application deleted");
    } catch (e) {
      toast.error("Could not delete application");
    }
  };

  if (!admissions) {
    return (
      <div className="flex justify-center py-20" data-testid="admissions-loading">
        <Loader2 className="w-8 h-8 text-sprout-dark animate-spin" />
      </div>
    );
  }

  return (
    <div data-testid="admissions-list">
      <h2 className="font-display font-semibold text-2xl text-navy">Admission Applications</h2>
      <p className="mt-1 text-sm text-slate-500">Every registration from the Admission page lands here in real time.</p>

      {admissions.length === 0 ? (
        <div className="mt-10 bg-white rounded-2xl border border-slate-200 p-14 text-center" data-testid="admissions-empty">
          <Baby className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="mt-3 text-sm text-slate-500 font-semibold">No applications yet. Share your Admission page link with parents!</p>
        </div>
      ) : (
        <div className="mt-8 flex flex-col gap-4">
          {admissions.map((a) => (
            <div key={a.id} className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6" data-testid={`admission-card-${a.id}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-3 flex-wrap">
                    <h3 className="font-display font-semibold text-lg text-navy">{a.child_name}</h3>
                    <span className="bg-navy-dark text-sprout text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full">
                      {a.class_applying}
                    </span>
                    <span className={`text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full ${statusCls[a.status] || statusCls.New}`} data-testid={`admission-status-${a.id}`}>
                      {a.status}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-500">
                    {a.gender}{a.dob && <> · DOB: {a.dob}</>} · Parent: <b className="text-navy">{a.parent_name}</b> ({a.relation})
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={a.status}
                    onChange={(ev) => setStatus(a.id, ev.target.value)}
                    className="rounded-full border border-slate-200 bg-cream px-3 py-1.5 text-xs font-bold text-navy focus:outline-none focus:ring-2 focus:ring-sprout"
                    data-testid={`admission-status-select-${a.id}`}
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  <button
                    onClick={() => remove(a.id)}
                    className="w-8 h-8 rounded-full bg-red-50 text-red-500 flex items-center justify-center hover:bg-red-500 hover:text-white transition-colors duration-300"
                    data-testid={`admission-delete-${a.id}`}
                    aria-label="Delete application"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs font-semibold text-slate-500">
                <a href={`tel:+91${a.phone.replace(/\D/g, "")}`} className="flex items-center gap-1.5 hover:text-sprout-dark"><Phone className="w-3.5 h-3.5" /> {a.phone}</a>
                {a.whatsapp && <a href={`https://wa.me/91${a.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 hover:text-sprout-dark">WhatsApp: {a.whatsapp}</a>}
                <a href={`https://mail.google.com/mail/?view=cm&fs=1&to=${a.email}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 hover:text-sprout-dark"><Mail className="w-3.5 h-3.5" /> {a.email}</a>
                <span className="text-slate-400">{new Date(a.created_at).toLocaleString()}</span>
              </div>
              {a.address && <p className="mt-2.5 text-xs text-slate-500">Address: {a.address}</p>}
              {a.message && <p className="mt-3 text-sm text-slate-600 bg-cream rounded-xl px-4 py-3 italic">“{a.message}”</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
