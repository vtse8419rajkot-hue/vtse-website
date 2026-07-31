"use client";

import { useRef, useState } from "react";
import { Upload, Link as LinkIcon, Trash2, X, Image as ImageIcon, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { fileToCompressedDataUrl, getBase64Size } from "@/lib/image-compress";

/**
 * ImageUploader — supports both file upload (→ compressed base64) and URL paste.
 * Images are compressed client-side to max 1024px, JPEG 0.7 quality (~100-200KB each).
 * Stores all images as a string array (base64 data URLs or https URLs).
 */
export default function ImageUploader({
  images,
  onChange,
  label = "Product Images",
  maxImages = 10,
}: {
  images: string[];
  onChange: (images: string[]) => void;
  label?: string;
  maxImages?: number;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [urlInput, setUrlInput] = useState("");
  const [showUrl, setShowUrl] = useState(false);
  const [compressing, setCompressing] = useState(false);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const remaining = maxImages - images.length;
    if (remaining <= 0) {
      toast.error(`Maximum ${maxImages} images allowed`);
      return;
    }

    const toProcess = Array.from(files).slice(0, remaining);
    setCompressing(true);

    try {
      const compressed: string[] = [];

      for (const file of toProcess) {
        if (!file.type.startsWith("image/")) {
          toast.error(`${file.name} is not an image`);
          continue;
        }

        // Compress image (1024px max, JPEG 0.7 quality)
        const dataUrl = await fileToCompressedDataUrl(file, 1024, 0.7);
        compressed.push(dataUrl);
      }

      if (compressed.length > 0) {
        const newImages = [...images, ...compressed];
        onChange(newImages);

        const totalKB = compressed.reduce((sum, img) => sum + getBase64Size(img), 0);
        toast.success(`${compressed.length} image(s) added (${totalKB}KB total)`);
      }
    } catch (err) {
      toast.error(`Upload failed: ${(err as Error).message}`);
    } finally {
      setCompressing(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const handleAddUrl = () => {
    const url = urlInput.trim();
    if (!url) {
      toast.error("Please enter a URL");
      return;
    }
    if (images.length >= maxImages) {
      toast.error(`Maximum ${maxImages} images allowed`);
      return;
    }
    if (!url.startsWith("http") && !url.startsWith("data:") && !url.startsWith("/")) {
      toast.error("URL must start with http, https, data:, or /");
      return;
    }
    onChange([...images, url]);
    setUrlInput("");
    setShowUrl(false);
    toast.success("Image URL added");
  };

  const handleRemove = (idx: number) => {
    const next = images.filter((_, i) => i !== idx);
    onChange(next);
  };

  const handleMove = (idx: number, dir: "left" | "right") => {
    const newIdx = dir === "left" ? idx - 1 : idx + 1;
    if (newIdx < 0 || newIdx >= images.length) return;
    const next = [...images];
    [next[idx], next[newIdx]] = [next[newIdx], next[idx]];
    onChange(next);
  };

  // Calculate total size
  const totalSize = images.reduce((sum, img) => sum + getBase64Size(img), 0);

  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <label className="block text-xs font-medium text-slate-600">
          {label} <span className="text-slate-400">({images.length}/{maxImages}{totalSize > 0 ? `, ${totalSize}KB` : ""})</span>
        </label>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={compressing || images.length >= maxImages}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-teal-50 text-teal-700 text-[11px] font-medium hover:bg-teal-100 disabled:opacity-50"
          >
            {compressing ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />}
            {compressing ? "Compressing..." : "Upload"}
          </button>
          <button
            type="button"
            onClick={() => setShowUrl((v) => !v)}
            disabled={images.length >= maxImages}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-100 text-slate-700 text-[11px] font-medium hover:bg-slate-200 disabled:opacity-50"
          >
            <LinkIcon size={12} /> Add URL
          </button>
        </div>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleFileUpload}
        className="hidden"
      />

      {showUrl && (
        <div className="flex gap-2 mb-2">
          <input
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleAddUrl(); } }}
            placeholder="https://example.com/image.jpg"
            className="flex-1 px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30"
          />
          <button
            type="button"
            onClick={handleAddUrl}
            className="px-3 py-2 rounded-lg bg-teal-600 text-white text-sm font-medium hover:bg-teal-700"
          >
            Add
          </button>
          <button
            type="button"
            onClick={() => { setShowUrl(false); setUrlInput(""); }}
            className="px-2 py-2 rounded-lg border border-slate-200 text-slate-500"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Image preview grid */}
      {images.length > 0 ? (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 mt-2">
          {images.map((img, idx) => (
            <div key={idx} className="relative group aspect-square rounded-lg overflow-hidden border border-slate-200 bg-slate-50">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img} alt={`Image ${idx + 1}`} className="w-full h-full object-cover" />
              {/* Size badge */}
              {img.startsWith("data:") && (
                <span className="absolute top-1 right-1 px-1 py-0.5 rounded bg-black/50 text-white text-[8px]">
                  {getBase64Size(img)}KB
                </span>
              )}
              {/* Overlay controls */}
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center gap-1 opacity-0 group-hover:opacity-100">
                {idx > 0 && (
                  <button
                    type="button"
                    onClick={() => handleMove(idx, "left")}
                    className="w-7 h-7 rounded-full bg-white/90 text-slate-700 flex items-center justify-center hover:bg-white"
                    title="Move left (set as primary)"
                  >
                    <span className="text-xs font-bold">←</span>
                  </button>
                )}
                {idx < images.length - 1 && (
                  <button
                    type="button"
                    onClick={() => handleMove(idx, "right")}
                    className="w-7 h-7 rounded-full bg-white/90 text-slate-700 flex items-center justify-center hover:bg-white"
                    title="Move right"
                  >
                    <span className="text-xs font-bold">→</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleRemove(idx)}
                  className="w-7 h-7 rounded-full bg-red-500 text-white flex items-center justify-center hover:bg-red-600"
                  title="Remove image"
                >
                  <Trash2 size={12} />
                </button>
              </div>
              {idx === 0 && (
                <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-teal-600 text-white text-[9px] font-bold uppercase">
                  Primary
                </span>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div
          onClick={() => fileRef.current?.click()}
          className="mt-2 border-2 border-dashed border-slate-300 rounded-lg p-6 text-center cursor-pointer hover:border-teal-400 hover:bg-teal-50/30 transition-colors"
        >
          <ImageIcon className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="text-xs text-slate-500">Click to upload images or use "Add URL"</p>
          <p className="text-[10px] text-slate-400 mt-1">PNG, JPG, WebP — auto-compressed to 1024px (max 10 images)</p>
        </div>
      )}
    </div>
  );
}
