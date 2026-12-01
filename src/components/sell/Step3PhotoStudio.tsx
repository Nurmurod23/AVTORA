import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Loader2,
  Maximize2,
  Star,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { PHOTO_ANGLE_LABELS, PHOTO_SHOT_GUIDE } from '../../data/sellOptions';
import type { DraftImageItem } from '../../types/car';
import { CarImage } from '../CarImage';
import { Button } from '../ui/button';
import { Select } from '../ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../ui/overlays';

interface Step3PhotoStudioProps {
  images: DraftImageItem[];
  compressing: boolean;
  dragActive: boolean;
  error?: string;
  onSetDragActive: (active: boolean) => void;
  onFilesSelected: (files: FileList | null) => void;
  onAddSamplePhoto: () => void;
  onMoveImage: (index: number, dir: -1 | 1) => void;
  onSetCoverImage: (id: string) => void;
  onUpdateImageAngle: (id: string, angleLabel: string) => void;
  onRemoveImage: (id: string) => void;
}

export function Step3PhotoStudio({
  images,
  compressing,
  dragActive,
  error,
  onSetDragActive,
  onFilesSelected,
  onAddSamplePhoto,
  onMoveImage,
  onSetCoverImage,
  onUpdateImageAngle,
  onRemoveImage,
}: Step3PhotoStudioProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            3. Avtomobil suratlari ({images.length}/15)
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Sifatli suratlar e&apos;longa bo&apos;lgan qiziqishni bir necha barobar oshiradi. Har bir surat avtomatik siqiladi.
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={onAddSamplePhoto}>
          <ImagePlus className="h-4 w-4" />
          Namuna surat qo&apos;shish
        </Button>
      </div>

      {/* Recommended Shot Guide */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <p className="text-xs font-bold text-slate-900 dark:text-white">
            Tavsiya etiladigan burchaklar ({Math.min(images.length, PHOTO_SHOT_GUIDE.length)}/{PHOTO_SHOT_GUIDE.length})
          </p>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Kunduzgi yorug&apos;likda olish tavsiya etiladi
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {PHOTO_SHOT_GUIDE.map((shot, idx) => {
            const covered = idx < images.length;
            return (
              <div
                key={shot.id}
                className={`flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs ${
                  covered
                    ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 font-semibold'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400'
                }`}
              >
                <CheckCircle2
                  className={`h-3.5 w-3.5 shrink-0 ${
                    covered ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-300 dark:text-slate-600'
                  }`}
                />
                <span className="truncate">{shot.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Upload Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          onSetDragActive(true);
        }}
        onDragLeave={() => onSetDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          onSetDragActive(false);
          onFilesSelected(e.dataTransfer.files);
        }}
        className={`rounded-2xl border-2 border-dashed p-8 text-center transition-colors ${
          dragActive
            ? 'border-amber-500 bg-amber-50/50 dark:bg-amber-950/20'
            : 'border-slate-300 dark:border-slate-700 hover:border-amber-400'
        }`}
      >
        <UploadCloud className="mx-auto h-10 w-10 text-slate-400 mb-3" />
        <p className="text-sm font-semibold text-slate-900 dark:text-white">
          Suratlarni shu yerga tashlang yoki qurilmadan tanlang
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          JPG, PNG, WEBP · Maksimal 15 ta surat · Mobil tarmoq uchun avtomatik siqiladi
        </p>
        <label className="mt-4 inline-flex h-11 cursor-pointer items-center justify-center rounded-xl bg-slate-900 px-5 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900">
          {compressing ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Siqilmoqda...
            </>
          ) : (
            'Surat tanlash'
          )}
          <input
            type="file"
            accept="image/*"
            multiple
            className="sr-only"
            onChange={(e) => onFilesSelected(e.target.files)}
          />
        </label>
      </div>

      {error && <p className="text-xs font-medium text-red-600">{error}</p>}

      {/* Uploaded Grid */}
      {images.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {images.map((img, idx) => (
            <div
              key={img.id}
              className={`group overflow-hidden rounded-2xl border-2 bg-white dark:bg-slate-900 ${
                img.is_cover ? 'border-amber-500' : 'border-slate-200 dark:border-slate-700'
              }`}
            >
              <div className="relative aspect-[4/3] bg-slate-100 dark:bg-slate-800">
                <CarImage src={img.url} alt={`Surat ${idx + 1}`} />
                <button
                  type="button"
                  onClick={() => setPreviewUrl(img.url)}
                  aria-label={`${idx + 1}-suratni kattalashtirib ko'rish`}
                  className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-lg bg-slate-950/70 text-white hover:bg-slate-950 cursor-pointer"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                </button>
                {typeof img.size_kb === 'number' && (
                  <span className="absolute left-2 bottom-2 rounded-md bg-slate-950/75 px-2 py-0.5 text-[11px] font-medium tabular-nums text-white">
                    {img.size_kb} KB
                  </span>
                )}
              </div>

              <div className="space-y-2 p-2.5 border-t border-slate-100 dark:border-slate-800">
                <Select
                  aria-label={`${idx + 1}-surat burchagi`}
                  value={img.angle_label || ''}
                  onChange={(e) => onUpdateImageAngle(img.id, e.target.value)}
                  className="h-9 text-xs"
                >
                  <option value="">Burchakni belgilang (ixtiyoriy)</option>
                  {PHOTO_ANGLE_LABELS.map((lbl) => (
                    <option key={lbl} value={lbl}>
                      {lbl}
                    </option>
                  ))}
                </Select>

                <div className="flex items-center justify-between gap-1">
                  <button
                    type="button"
                    onClick={() => onSetCoverImage(img.id)}
                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold cursor-pointer ${
                      img.is_cover
                        ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Star className={`h-3.5 w-3.5 ${img.is_cover ? 'fill-amber-500 text-amber-500' : ''}`} />
                    {img.is_cover ? 'Muqova' : 'Asosiy'}
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onMoveImage(idx, -1)}
                      disabled={idx === 0}
                      aria-label={`${idx + 1}-suratni chapga surish`}
                      className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onMoveImage(idx, 1)}
                      disabled={idx === images.length - 1}
                      aria-label={`${idx + 1}-suratni o'ngga surish`}
                      className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveImage(img.id)}
                      aria-label={`${idx + 1}-suratni o'chirish`}
                      className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={Boolean(previewUrl)} onOpenChange={(open) => !open && setPreviewUrl(null)}>
        <DialogContent className="max-w-3xl p-3 bg-slate-950 border-slate-800 text-white">
          <DialogHeader className="sr-only">
            <DialogTitle>Suratni ko&apos;rish</DialogTitle>
            <DialogDescription>Yuklangan avtomobil surati</DialogDescription>
          </DialogHeader>
          {previewUrl && (
            <div className="aspect-[4/3] w-full overflow-hidden rounded-xl bg-slate-900">
              <CarImage src={previewUrl} alt="Yuklangan surat" className="object-contain" />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
