"use client";
import { useState, useRef } from "react";
import { Upload, X, Link2, Image as ImageIcon } from "lucide-react";

interface ImageUploaderProps {
  images: string[];
  onChange: (images: string[]) => void;
  label?: string;
  maxImages?: number;
}

export default function ImageUploader({ images, onChange, label = "Images", maxImages = 10 }: ImageUploaderProps) {
  const [urlInput, setUrlInput] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    const newImages = [...images];
    Array.from(files).forEach((file) => {
      if (newImages.length >= maxImages) return;
      if (file.size > 5 * 1024 * 1024) {
        alert(`${file.name} is too large (max 5MB)`);
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        newImages.push(reader.result as string);
        onChange([...newImages]);
      };
      reader.readAsDataURL(file);
    });
    if (fileRef.current) fileRef.current.value = "";
  };

  const handleUrlAdd = () => {
    if (!urlInput.trim()) return;
    if (images.length >= maxImages) return;
    onChange([...images, urlInput.trim()]);
    setUrlInput("");
  };

  const removeImage = (index: number) => {
    onChange(images.filter((_, i) => i !== index));
  };

  const moveLeft = (index: number) => {
    if (index === 0) return;
    const newImages = [...images];
    [newImages[index - 1], newImages[index]] = [newImages[index], newImages[index - 1]];
    onChange(newImages);
  };

  const moveRight = (index: number) => {
    if (index === images.length - 1) return;
    const newImages = [...images];
    [newImages[index + 1], newImages[index]] = [newImages[index], newImages[index + 1]];
    onChange(newImages);
  };

  return (
    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
      <label className="text-xs font-medium text-slate-600 mb-2 block">{label} (max {maxImages})</label>
      {/* Upload buttons */}
      <div className="flex gap-2 mb-3">
        <button type="button" onClick={() => fileRef.current?.click()} className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-teal-600 text-white text-xs font-medium hover:bg-teal-700 transition-colors">
          <Upload size={14} /> Upload File
        </button>
        <input ref={fileRef} type="file" accept="image/*" multiple onChange={handleFileUpload} className="hidden" />
        <div className="flex flex-1 gap-1">
          <input type="text" value={urlInput} onChange={(e) => setUrlInput(e.target.value)} placeholder="Paste image URL (https://...)" className="flex-1 px-3 py-2 rounded-lg border border-slate-200 text-xs" onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleUrlAdd())} />
          <button type="button" onClick={handleUrlAdd} className="px-3 py-2 rounded-lg bg-slate-200 text-slate-700 text-xs font-medium hover:bg-slate-300 transition-colors">
            <Link2 size={14} />
          </button>
        </div>
      </div>
      {/* Image preview grid */}
      {images.length > 0 && (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
          {images.map((img, i) => (
            <div key={i} className="relative group aspect-square rounded-lg overflow-hidden border border-slate-200 bg-white">
              <img src={img} alt={`Image ${i + 1}`} className="w-full h-full object-cover" />
              {i === 0 && <span className="absolute top-1 left-1 bg-amber-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">PRIMARY</span>}
              {/* Controls */}
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1">
                <button type="button" onClick={() => moveLeft(i)} disabled={i === 0} className="p-1 bg-white/90 rounded text-slate-700 disabled:opacity-30 text-xs">←</button>
                <button type="button" onClick={() => removeImage(i)} className="p-1 bg-red-500 text-white rounded text-xs"><X size={12} /></button>
                <button type="button" onClick={() => moveRight(i)} disabled={i === images.length - 1} className="p-1 bg-white/90 rounded text-slate-700 disabled:opacity-30 text-xs">→</button>
              </div>
            </div>
          ))}
        </div>
      )}
      {images.length === 0 && (
        <div className="flex flex-col items-center justify-center py-6 text-slate-400">
          <ImageIcon size={32} className="mb-2 opacity-50" />
          <p className="text-xs">No images yet. Upload files or paste URLs.</p>
        </div>
      )}
      <p className="text-[10px] text-slate-400 mt-2">{images.length} / {maxImages} images</p>
    </div>
  );
}
