import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Trash2,
  Phone,
  Mail,
  CalendarDays,
  Loader2,
  Inbox,
} from "lucide-react";
import { api } from "@/lib/api";

const STATUSES = ["New", "Contacted", "Tour Scheduled"];

const statusCls = {
  New: "bg-sprout text-navy-dark",
  Contacted: "bg-sky-100 text-sky-700",
  "Tour Scheduled": "bg-navy-dark text-sprout",
};

export default function EnquiriesList() {
  const [enquiries, setEnquiries] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const response = await api.get("/enquiries");
      setEnquiries(response.data);
    } catch (error) {
      setLoadError("Could not load enquiries. Please try again.");
      toast.error("Could not load enquiries");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const setStatus = async (id, status) => {
    try {
      await api.patch(`/enquiries/${id}`, { status });
      setEnquiries((prev) =>
        prev.map((e) => (e.id === id ? { ...e, status } : e)),
      );
      toast.success(`Marked as ${status}`);
    } catch (e) {
      toast.error("Could not update status");
    }
  };

  const remove = async (id) => {
    if (!window.confirm("Delete this enquiry permanently?")) return;
    try {
      await api.delete(`/enquiries/${id}`);
      setEnquiries((prev) => prev.filter((e) => e.id !== id));
      toast.success("Enquiry deleted");
    } catch (e) {
      toast.error("Could not delete enquiry");
    }
  };

  if (loading && !enquiries) {
    return (
      <div
        className="flex justify-center py-20"
        data-testid="enquiries-loading"
      >
        <Loader2 className="w-8 h-8 text-sprout-dark animate-spin" />
      </div>
    );
  }

  if (!enquiries) {
    return (
      <div
        className="mt-10 bg-white rounded-2xl border border-slate-200 p-10 text-center"
        data-testid="enquiries-error"
        role="alert"
      >
        <p className="text-sm text-slate-600">
          {loadError || "Could not load enquiries. Please try again."}
        </p>
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="mt-4 rounded-full bg-navy-dark px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-sprout hover:text-navy-dark disabled:opacity-60"
          data-testid="enquiries-retry"
        >
          {loading ? "Retrying..." : "Retry"}
        </button>
      </div>
    );
  }

  return (
    <div data-testid="enquiries-list">
      {loadError && (
        <div
          className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3"
          role="alert"
          data-testid="enquiries-refresh-error"
        >
          <p className="text-sm text-red-700">{loadError}</p>
          <button
            type="button"
            onClick={load}
            disabled={loading}
            className="text-sm font-bold text-red-700 underline disabled:opacity-60"
            data-testid="enquiries-retry"
          >
            {loading ? "Retrying..." : "Retry"}
          </button>
        </div>
      )}
      <h2 className="font-display font-semibold text-2xl text-navy">
        Admission Enquiries
      </h2>
      <p className="mt-1 text-sm text-slate-500">
        Every form submission from your website lands here in real time.
      </p>

      {enquiries.length === 0 ? (
        <div
          className="mt-10 bg-white rounded-2xl border border-slate-200 p-14 text-center"
          data-testid="enquiries-empty"
        >
          <Inbox className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="mt-3 text-sm text-slate-500 font-semibold">
            No enquiries yet. Share your website link with parents!
          </p>
        </div>
      ) : (
        <div className="mt-8 flex flex-col gap-4">
          {enquiries.map((e) => (
            <div
              key={e.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6"
              data-testid={`enquiry-card-${e.id}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-3 flex-wrap">
                    <h3 className="font-display font-semibold text-lg text-navy">
                      {e.parent_name}
                    </h3>
                    <span
                      className={`text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full ${statusCls[e.status] || statusCls.New}`}
                      data-testid={`enquiry-status-${e.id}`}
                    >
                      {e.status}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-500">
                    For <b className="text-navy">{e.child_name}</b> ·{" "}
                    {e.child_age}
                    {e.program && <> · {e.program}</>}
                    {e.preferred_timing && <> · {e.preferred_timing}</>}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={e.status}
                    onChange={(ev) => setStatus(e.id, ev.target.value)}
                    className="rounded-full border border-slate-200 bg-cream px-3 py-1.5 text-xs font-bold text-navy focus:outline-none focus:ring-2 focus:ring-sprout"
                    data-testid={`enquiry-status-select-${e.id}`}
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={() => remove(e.id)}
                    className="w-8 h-8 rounded-full bg-red-50 text-red-500 flex items-center justify-center hover:bg-red-500 hover:text-white transition-colors duration-300"
                    data-testid={`enquiry-delete-${e.id}`}
                    aria-label="Delete enquiry"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs font-semibold text-slate-500">
                <a
                  href={`tel:${e.phone.replace(/\s/g, "")}`}
                  className="flex items-center gap-1.5 hover:text-sprout-dark"
                >
                  <Phone className="w-3.5 h-3.5" /> {e.phone}
                </a>
                <a
                  href={`https://mail.google.com/mail/?view=cm&fs=1&to=${e.email}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 hover:text-sprout-dark"
                >
                  <Mail className="w-3.5 h-3.5" /> {e.email}
                </a>
                {e.visit_date && (
                  <span className="flex items-center gap-1.5">
                    <CalendarDays className="w-3.5 h-3.5" /> Visit:{" "}
                    {e.visit_date}
                  </span>
                )}
                <span className="text-slate-400">
                  {new Date(e.created_at).toLocaleString()}
                </span>
              </div>
              {e.message && (
                <p className="mt-3 text-sm text-slate-600 bg-cream rounded-xl px-4 py-3 italic">
                  “{e.message}”
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
