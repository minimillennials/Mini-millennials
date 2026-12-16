import { useEffect, useRef, useState } from "react";
import { UploadCloud, X, Loader2 } from "lucide-react";

// Must match the backend limits in server.py.
const ACCEPTED = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_BYTES = 5 * 1024 * 1024;

const problemWith = (file) => {
  if (!ACCEPTED.includes(file.type)) return `${file.name}: only JPG, PNG, WEBP or GIF images are allowed`;
  if (file.size > MAX_BYTES) return `${file.name}: larger than 5 MB`;
  if (file.size === 0) return `${file.name}: the file is empty`;
  return null;
};

/** Selected files with their preview URLs. Kept by the parent so it survives switching tabs. */
export function useImageQueue() {
  const [items, setItems] = useState([]);
  const [rejected, setRejected] = useState([]);
  const nextKey = useRef(0);
  const previews = useRef(new Set());

  useEffect(() => {
    const urls = previews.current;
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, []);

  const add = (fileList) => {
    const files = Array.from(fileList);
    setRejected(files.map(problemWith).filter(Boolean));
    const accepted = files
      .filter((file) => !problemWith(file))
      .map((file) => {
        const preview = URL.createObjectURL(file);
        previews.current.add(preview);
        nextKey.current += 1;
        return { key: nextKey.current, file, preview, status: "ready", error: "" };
      });
    setItems((current) => [...current, ...accepted]);
  };

  const update = (key, patch) =>
    setItems((current) => current.map((i) => (i.key === key ? { ...i, ...patch } : i)));

  const remove = (key) =>
    setItems((current) => {
      const gone = current.find((i) => i.key === key);
      if (gone) {
        URL.revokeObjectURL(gone.preview);
        previews.current.delete(gone.preview);
      }
      return current.filter((i) => i.key !== key);
    });

  return { items, rejected, add, update, remove };
}

export default function GalleryDropzone({ queue, disabled }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    if (!disabled) queue.add(e.dataTransfer.files);
  };

  return (
    <div>
      <button
        type="button"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`w-full rounded-xl border-2 border-dashed px-4 py-8 flex flex-col items-center gap-2 transition-colors duration-300 disabled:opacity-60 ${
          dragging ? "border-sprout bg-sprout/10" : "border-slate-200 hover:border-sprout"
        }`}
        data-testid="gallery-dropzone"
      >
        <UploadCloud className="w-7 h-7 text-navy" />
        <span className="text-sm font-bold text-navy">Drag and drop photos here, or click to choose</span>
        <span className="text-xs text-slate-400">JPG, PNG, WEBP or GIF, up to 5 MB each</span>
      </button>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={ACCEPTED.join(",")}
        className="hidden"
        onChange={(e) => {
          queue.add(e.target.files);
          e.target.value = ""; // so the same file can be chosen again
        }}
        data-testid="gallery-file-input"
      />

      {queue.rejected.length > 0 && (
        <ul className="mt-2 space-y-0.5 text-xs font-bold text-red-500" role="alert" data-testid="gallery-file-errors">
          {queue.rejected.map((message, i) => (
            <li key={i}>{message}</li>
          ))}
        </ul>
      )}

      {queue.items.length > 0 && (
        <ul className="mt-3 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3" data-testid="gallery-previews">
          {queue.items.map((item) => (
            <li key={item.key} className="relative">
              <img src={item.preview} alt={item.file.name} className="w-full h-24 object-cover rounded-xl border border-slate-200" />
              {item.status === "uploading" && (
                <span className="absolute inset-x-0 top-0 h-24 rounded-xl bg-navy-dark/60 flex items-center justify-center">
                  <Loader2 className="w-6 h-6 text-white animate-spin" aria-label="Uploading" />
                </span>
              )}
              {!disabled && (
                <button
                  type="button"
                  onClick={() => queue.remove(item.key)}
                  className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-red-500 text-white flex items-center justify-center"
                  aria-label={`Remove ${item.file.name}`}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <p className="mt-1 text-xs text-slate-500 truncate">{item.file.name}</p>
              {item.error && <p className="text-xs font-bold text-red-500">{item.error}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
