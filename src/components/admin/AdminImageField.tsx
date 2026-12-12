"use client";

import { ImagePlus, X } from "lucide-react";

interface AdminImageFieldProps {
  id: string;
  label: string;
  value: string;
  hint?: string;
  uploading: boolean;
  onChange: (url: string) => void;
  onUploadImage: (file: File) => Promise<string | null>;
}

export function AdminImageField({
  id, label, value, hint, uploading, onChange, onUploadImage,
}: AdminImageFieldProps) {
  return (
    <div className="space-y-2 min-w-0">
      <label htmlFor={id} className="block text-xs font-semibold">{label}</label>
      {hint && <p id={`${id}-hint`} className="text-xs text-slate-500 dark:text-zinc-400">{hint}</p>}
      <div className="flex flex-wrap gap-2">
        <input
          id={id}
          type="text"
          value={value}
          onChange={event => onChange(event.target.value)}
          aria-describedby={hint ? `${id}-hint` : undefined}
          placeholder="/uploads/... veya https://..."
          className="min-w-0 flex-1 basis-48 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 text-sm"
        />
        <label className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-700 text-xs font-semibold ${uploading ? "opacity-50" : "cursor-pointer hover:border-indigo-500"}`}>
          <ImagePlus className="w-4 h-4" aria-hidden="true" />
          <span>{uploading ? "Yükleniyor..." : "Görsel yükle"}</span>
          <input
            type="file"
            aria-label={`${label} yükle`}
            accept="image/png,image/jpeg,image/webp,image/gif"
            className="sr-only"
            disabled={uploading}
            onChange={async event => {
              const input = event.currentTarget;
              const file = input.files?.[0];
              if (!file) return;
              const url = await onUploadImage(file);
              if (url) onChange(url);
              input.value = "";
            }}
          />
        </label>
        {value && <button
          type="button"
          onClick={() => onChange("")}
          disabled={uploading}
          aria-label={`${label} kaldır`}
          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 text-xs"
        ><X size={14} aria-hidden="true" />Kaldır</button>}
      </div>
      {value && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value} alt={`${label} önizleme`} className="h-28 max-w-full rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-100 dark:bg-zinc-950 object-contain" />
      )}
    </div>
  );
}
