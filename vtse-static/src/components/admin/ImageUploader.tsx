"use client";
import { useState, useRef, useCallback } from "react";
import { Upload, X, Link2, Image as ImageIcon, ChevronLeft, ChevronRight, Plus } from "lucide-react";

interface ImageUploaderProps {
  images: string[];
  onChange: (images: string[]) => void;
  label?: string;
  maxImages?: number;
}

export default function ImageUploader({ images, onChange, label = "Images", maxImages = 15 }: ImageUploaderProps) {
  const [urlInput, setUrlInput] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const addImages = useCallback((files: FileList | File[]) => {
    const fileArray = Array.from(files).filter(f => f.type.startsWith("image/"));
    if (fileArray.length === 0) return;

    setUploading(true);
    const newImages = [...images];
    let processed = 0;

    fileArray.forEach((file) => {
      if (newImages.length >= maxImages) {
        setUploading(false);
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        alert(`${file.name} is too large (max 5MB)`);
        processed++;
        if (processed === fileArray.length) setUploading(false);
        return;
      }

      // Compress image before converting to base64
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          // Compress: max 1200px width, JPEG quality 0.8
          const canvas = document.createElement("canvas");
          let width = img.width;
          let height = img.height;
          const maxWidth = 1200;
          if (width > maxWidth) {
            height = (height * maxWidth) / width;
            width = maxWidth;
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            const compressed = canvas.toDataURL("image/jpeg", 0.8);
            if (newImages.length < maxImages) {
              newImages.push(compressed);
              onChange([...newImages]);
            }
          }
          processed++;
          if (processed === fileArray.length) setUploading(false);
        };
        img.src = reader.result as string;
      };
      reader.readAsDataURL(file);
    });
    if (fileRef.current) fileRef.current.value = "";
  }, [images, maxImages, onChange]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) addImages(e.target.files);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files) addImages(e.dataTransfer.files);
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
    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
      <div className="flex items-center justify-between mb-3">
        <label className="text-sm font-medium text-slate-700">{label}</label>
        <span className="text-xs text-slate-400">{images.length} / {maxImages} images</span>
      </div>

      {/* Drag & Drop area + Upload button */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => fileRef.current?.click()}
        className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors mb-3 ${
          dragOver ? "border-teal-500 bg-teal-50" : "border-slate-300 hover:border-teal-400 hover:bg-slate-50"
        }`}
      >
        <input ref={fileRef} type="file" accept="image/*" multiple onChange={handleFileUpload} className="hidden" />
        {uploading ? (
          <div className="flex flex-col items-center">
            <div className="w-8 h-8 border-2 border-teal-600 border-t-transparent rounded-full animate-spin mb-2"></div>
            <p className="text-xs text-teal-600 font-medium">Uploading & compressing...</p>
          </div>
        ) : (
          <div className="flex flex-col items-center">
            <div className="w-12 h-12 rounded-full bg-teal-100 flex items-center justify-center mb-2">
              <Upload className="w-6 h-6 text-teal-600" />
            </div>
            <p className="text-sm font-medium text-slate-700">Click to upload or drag & drop</p>
            <p className="text-xs text-slate-400 mt-1">Select multiple images (max 5MB each, auto-compressed)</p>
          </div>
        )}
      </div>

      {/* URL paste option */}
      <div className="flex gap-1 mb-3">
        <input type="text" value={urlInput} onChange={(e) => setUrlInput(e.target.value)} placeholder="Or paste image URL (https://...)" className="flex-1 px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500/40" onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleUrlAdd())} />
        <button type="button" onClick={handleUrlAdd} className="px-3 py-2 rounded-lg bg-slate-200 text-slate-700 text-xs font-medium hover:bg-slate-300 transition-colors">
          <Link2 size={14} />
        </button>
      </div>

      {/* Image preview grid with controls */}
      {images.length > 0 && (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
          {images.map((img, i) => (
            <div key={i} className="relative group aspect-square rounded-lg overflow-hidden border border-slate-200 bg-white shadow-sm">
              <img src={img} alt={`Image ${i + 1}`} className="w-full h-full object-cover" />
              {/* Primary badge */}
              {i === 0 && <span className="absolute top-1 left-1 bg-amber-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full shadow">PRIMARY</span>}
              {/* Image number */}
              <span className="absolute top-1 right-1 bg-black/50 text-white text-[9px] px-1 py-0.5 rounded">{i + 1}</span>
              {/* Hover controls */}
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1">
                <button type="button" onClick={(e) => { e.stopPropagation(); moveLeft(i); }} disabled={i === 0} className="p-1.5 bg-white/90 rounded text-slate-700 disabled:opacity-30 hover:bg-white transition-colors">
                  <ChevronLeft size={14} />
                </button>
                <button type="button" onClick={(e) => { e.stopPropagation(); removeImage(i); }} className="p-1.5 bg-red-500 text-white rounded hover:bg-red-600 transition-colors">
                  <X size={14} />
                </button>
                <button type="button" onClick={(e) => { e.stopPropagation(); moveRight(i); }} disabled={i === images.length - 1} className="p-1.5 bg-white/90 rounded text-slate-700 disabled:opacity-30 hover:bg-white transition-colors">
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          ))}
          {/* Add more button (if under limit) */}
          {images.length < maxImages && (
            <button type="button" onClick={() => fileRef.current?.click()} className="aspect-square rounded-lg border-2 border-dashed border-slate-300 flex items-center justify-center text-slate-400 hover:border-teal-500 hover:text-teal-500 transition-colors">
              <Plus size={24} />
            </button>
          )}
        </div>
      )}

      {images.length === 0 && !uploading && (
        <div className="flex flex-col items-center justify-center py-4 text-slate-400">
          <ImageIcon size={28} className="mb-2 opacity-50" />
          <p className="text-xs">No images yet. Upload from device or paste URL.</p>
        </div>
      )}
    </div>
  );
}
