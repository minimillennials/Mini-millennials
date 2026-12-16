import { useState } from "react";
import { toast } from "sonner";
import { Plus, Trash2, ImagePlus } from "lucide-react";
import { api, mediaUrl } from "@/lib/api";
import GalleryDropzone, { useImageQueue } from "@/components/admin/GalleryDropzone";
import { useSite } from "@/context/SiteContext";

const CATEGORIES = ["Playgroup", "Nursery", "Kindergarten", "Activity Studio", "Outdoor", "Events"];

const inputCls =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-navy placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sprout focus:border-sprout transition-all duration-300";

export default function GalleryManager() {
  const { gallery, refresh } = useSite();
  const [url, setUrl] = useState("");
  const [caption, setCaption] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [adding, setAdding] = useState(false);
  const [mode, setMode] = useState("url");
  const queue = useImageQueue();
  const isUpload = mode === "upload";

  const add = async (e) => {
    e.preventDefault();
    setAdding(true);
    try {
      await api.post("/gallery", { url, caption, category });
      await refresh();
      setUrl("");
      setCaption("");
      toast.success("Photo added to your website gallery");
    } catch (err) {
      toast.error("Could not add photo. Check the image URL.");
    } finally {
      setAdding(false);
    }
  };

  // Files go one at a time so a failure is reported against its own file and can be retried.
  const upload = async (e) => {
    e.preventDefault();
    if (queue.items.length === 0) return;
    setAdding(true);
    let added = 0;
    let failed = 0;
    for (const entry of queue.items) {
      queue.update(entry.key, { status: "uploading", error: "" });
      try {
        await api.post("/gallery/upload", entry.file, {
          params: { caption, category },
          headers: { "Content-Type": entry.file.type },
        });
        queue.remove(entry.key);
        added += 1;
      } catch (err) {
        const detail = err.response?.data?.detail;
        const message =
          err.response?.status === 401
            ? "Your session expired. Please log in again."
            : typeof detail === "string"
              ? detail
              : "Upload failed. Check your connection and try again.";
        queue.update(entry.key, { status: "error", error: message });
        failed += 1;
      }
    }
    if (added) {
      await refresh();
      toast.success(added === 1 ? "Photo added to your website gallery" : `${added} photos added to your website gallery`);
    }
    if (failed) toast.error(failed === 1 ? "1 photo could not be uploaded" : `${failed} photos could not be uploaded`);
    else setCaption("");
    setAdding(false);
  };

  const remove = async (id) => {
    if (!window.confirm("Remove this photo from the website?")) return;
    try {
      await api.delete(`/gallery/${id}`);
      await refresh();
      toast.success("Photo removed");
    } catch (err) {
      toast.error("Could not remove photo");
    }
  };

  return (
    <div data-testid="gallery-manager">
      <h2 className="font-display font-semibold text-2xl text-navy">Photo Gallery</h2>
      <p className="mt-1 text-sm text-slate-500">Paste an image link or upload photos from your device, and they appear on your site instantly.</p>

      <div className="mt-6 inline-flex rounded-xl border border-slate-200 bg-white p-1" role="group" aria-label="How to add photos">
        {[
          ["url", "Image URL"],
          ["upload", "Upload File"],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            disabled={adding}
            aria-pressed={mode === id}
            onClick={() => setMode(id)}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition-colors duration-300 disabled:opacity-60 ${
              mode === id ? "bg-navy-dark text-white" : "text-slate-500 hover:text-navy"
            }`}
            data-testid={`gallery-mode-${id}`}
          >
            {label}
          </button>
        ))}
      </div>

      <form
        onSubmit={isUpload ? upload : add}
        className={`mt-3 bg-white rounded-2xl border border-slate-200 p-6 grid gap-3 items-end ${
          isUpload ? "sm:grid-cols-[1fr_180px_auto]" : "sm:grid-cols-[1fr_1fr_180px_auto]"
        }`}
        data-testid="gallery-add-form"
      >
        {isUpload ? (
          <div className="sm:col-span-full">
            <GalleryDropzone queue={queue} disabled={adding} />
          </div>
        ) : (
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Image URL *</label>
            <input required type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." className={inputCls} data-testid="gallery-add-url" />
          </div>
        )}
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Caption</label>
          <input value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Art & craft morning" className={inputCls} data-testid="gallery-add-caption" />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Category</label>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputCls} data-testid="gallery-add-category">
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          disabled={adding || (isUpload && queue.items.length === 0)}
          className="flex items-center justify-center gap-2 bg-navy-dark text-white font-bold px-5 py-2.5 rounded-xl hover:bg-sprout hover:text-navy-dark transition-colors duration-300 disabled:opacity-60"
          data-testid="gallery-add-btn"
        >
          {adding ? <Plus className="w-4 h-4 animate-spin" /> : <ImagePlus className="w-4 h-4" />}
          {!isUpload ? "Add" : adding ? "Uploading..." : "Upload"}
        </button>
      </form>

      <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-4" data-testid="gallery-admin-grid">
        {gallery.map((item) => (
          <div key={item.id} className="group relative rounded-2xl overflow-hidden bg-white border border-slate-200" data-testid={`gallery-admin-item-${item.id}`}>
            <img src={mediaUrl(item.url)} alt={item.caption} className="w-full h-40 object-cover" loading="lazy" />
            <div className="p-3">
              <p className="text-xs font-bold text-navy truncate">{item.caption || "Untitled"}</p>
              <p className="text-[10px] font-bold uppercase tracking-widest text-sprout-dark mt-0.5">{item.category}</p>
            </div>
            <button
              onClick={() => remove(item.id)}
              className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-red-500 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 hover:scale-110 transition-all duration-300"
              data-testid={`gallery-delete-${item.id}`}
              aria-label="Delete photo"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
        {gallery.length === 0 && (
          <p className="col-span-full text-center text-sm text-slate-400 py-12">No photos yet — add your first classroom photo above.</p>
        )}
      </div>
    </div>
  );
}
