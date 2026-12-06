import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowLeftRight,
  Camera,
  Lock,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { POSE_LABELS } from '../lib/motivation';
import type { PhotoPose, ProgressPhoto } from '../types/motivation';

interface ProgressPhotosPanelProps {
  photos: ProgressPhoto[];
  latestWeightKg: number;
  latestBodyFatPct: number | null;
  onUpload: (
    file: File,
    meta: {
      takenAt: string;
      pose: PhotoPose;
      weightKg: number | null;
      bodyFatPct: number | null;
      notes: string | null;
    },
  ) => Promise<void>;
  onDelete: (photo: ProgressPhoto) => Promise<void>;
}

export function ProgressPhotosPanel({
  photos,
  latestWeightKg,
  latestBodyFatPct,
  onUpload,
  onDelete,
}: ProgressPhotosPanelProps) {
  const [showUpload, setShowUpload] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [pose, setPose] = useState<PhotoPose>('front');
  const [takenAt, setTakenAt] = useState(() => new Date().toISOString().slice(0, 10));
  const [weightInput, setWeightInput] = useState(latestWeightKg.toFixed(1));
  const [bodyFatInput, setBodyFatInput] = useState(
    latestBodyFatPct != null ? latestBodyFatPct.toFixed(1) : '',
  );
  const [notes, setNotes] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Vorher/Nachher-Auswahl (Standard: ältestes Foto links, neuestes rechts)
  const [beforeId, setBeforeId] = useState<string>('');
  const [afterId, setAfterId] = useState<string>('');

  useEffect(() => {
    if (photos.length >= 2) {
      if (!afterId || !photos.some((p) => p.id === afterId)) {
        setAfterId(photos[0].id);
      }
      if (!beforeId || !photos.some((p) => p.id === beforeId)) {
        setBeforeId(photos[photos.length - 1].id);
      }
    }
  }, [photos, beforeId, afterId]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setError(null);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!selectedFile) {
      setError('Bitte wähle zuerst ein Foto aus.');
      return;
    }

    const weight = weightInput.trim()
      ? Number.parseFloat(weightInput.replace(',', '.'))
      : null;
    const bodyFat = bodyFatInput.trim()
      ? Number.parseFloat(bodyFatInput.replace(',', '.'))
      : null;

    setUploading(true);
    setError(null);
    try {
      await onUpload(selectedFile, {
        takenAt: new Date(`${takenAt}T09:00:00`).toISOString(),
        pose,
        weightKg: weight != null && !Number.isNaN(weight) ? weight : null,
        bodyFatPct: bodyFat != null && !Number.isNaN(bodyFat) ? bodyFat : null,
        notes: notes.trim() || null,
      });
      setShowUpload(false);
      setSelectedFile(null);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
      setNotes('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Foto-Upload fehlgeschlagen. Wurde der Storage-Bucket schon angelegt?',
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(photo: ProgressPhoto) {
    setDeletingId(photo.id);
    try {
      await onDelete(photo);
    } finally {
      setDeletingId(null);
    }
  }

  const beforePhoto = photos.find((p) => p.id === beforeId) ?? null;
  const afterPhoto = photos.find((p) => p.id === afterId) ?? null;

  const daysDiff =
    beforePhoto && afterPhoto
      ? Math.round(
          Math.abs(new Date(afterPhoto.taken_at).getTime() - new Date(beforePhoto.taken_at).getTime()) /
            (24 * 60 * 60 * 1000),
        )
      : null;

  const weightDiff =
    beforePhoto?.weight_kg != null && afterPhoto?.weight_kg != null
      ? Number((afterPhoto.weight_kg - beforePhoto.weight_kg).toFixed(1))
      : null;

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-teal-50 text-teal-600 dark:bg-teal-950/70 dark:text-teal-400">
            <Camera className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold">Privater Fortschrittsfoto-Tresor</h2>
            <p className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
              <Lock className="h-3 w-3 text-emerald-600" />
              Privat gespeichert (nur dein Konto) · automatisch mit Gewicht & RENPHO-KFA verknüpft
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setWeightInput(latestWeightKg.toFixed(1));
            setBodyFatInput(latestBodyFatPct != null ? latestBodyFatPct.toFixed(1) : '');
            setShowUpload(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-2xl bg-teal-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-teal-700"
        >
          <Plus className="h-4 w-4" />
          Foto hochladen
        </button>
      </div>

      {/* Vorher / Nachher Vergleich */}
      {photos.length >= 2 && beforePhoto && afterPhoto && (
        <div className="mb-6 rounded-2xl border border-teal-200/70 bg-teal-50/40 p-4 dark:border-teal-900/50 dark:bg-teal-950/20">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-teal-900 dark:text-teal-100">
              <ArrowLeftRight className="h-4 w-4 text-teal-600 dark:text-teal-400" />
              <span>Vorher / Nachher-Vergleich</span>
            </div>
            <div className="flex flex-wrap gap-2 text-xs font-semibold">
              {daysDiff != null && (
                <span className="rounded-full bg-white px-2.5 py-1 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  {daysDiff} Tage Abstand
                </span>
              )}
              {weightDiff != null && (
                <span
                  className={`rounded-full px-2.5 py-1 ${
                    weightDiff <= 0
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                      : 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
                  }`}
                >
                  {weightDiff > 0 ? `+${weightDiff.toFixed(1)}` : weightDiff.toFixed(1)} kg
                </span>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {[
              { label: 'Vorher', value: beforeId, onChange: setBeforeId, photo: beforePhoto },
              { label: 'Nachher', value: afterId, onChange: setAfterId, photo: afterPhoto },
            ].map((slot) => (
              <div key={slot.label} className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    {slot.label}
                  </span>
                  <select
                    value={slot.value}
                    onChange={(e) => slot.onChange(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
                  >
                    {photos.map((p) => (
                      <option key={p.id} value={p.id}>
                        {new Date(p.taken_at).toLocaleDateString('de-DE')} · {POSE_LABELS[p.pose]}
                        {p.weight_kg != null ? ` (${p.weight_kg} kg)` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-950">
                  {slot.photo.signedUrl ? (
                    <img
                      src={slot.photo.signedUrl}
                      alt={`Fortschritt ${slot.label}`}
                      loading="lazy"
                      decoding="async"
                      className="h-72 w-full object-contain bg-slate-900/5 dark:bg-slate-950"
                    />
                  ) : (
                    <div className="flex h-72 items-center justify-center text-xs text-slate-400">
                      Bild lädt...
                    </div>
                  )}
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-white px-3 py-2 text-xs dark:bg-slate-900">
                    <span className="font-semibold">
                      {new Date(slot.photo.taken_at).toLocaleDateString('de-DE')} ·{' '}
                      {POSE_LABELS[slot.photo.pose]}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      {slot.photo.weight_kg != null ? `${slot.photo.weight_kg.toFixed(1)} kg` : '–'}
                      {slot.photo.body_fat_pct != null ? ` · ${slot.photo.body_fat_pct.toFixed(1)}% KFA` : ''}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Galerie */}
      {photos.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center dark:border-slate-700 dark:bg-slate-800/30">
          <Camera className="mx-auto mb-2 h-8 w-8 text-slate-400" />
          <p className="text-sm font-semibold">Noch kein Fortschrittsfoto gespeichert</p>
          <p className="mx-auto mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
            Lade dein erstes Startfoto hoch (z. B. Frontansicht im gleichen Licht). Ab dem zweiten
            Foto schaltest du automatisch den Vorher/Nachher-Vergleich frei!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {photos.map((photo) => (
            <div
              key={photo.id}
              className="group overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/40"
            >
              <div className="relative aspect-[3/4] overflow-hidden bg-slate-900/5 dark:bg-slate-950">
                {photo.signedUrl ? (
                  <>
                    <img
                      src={photo.signedUrl}
                      alt=""
                      aria-hidden="true"
                      loading="lazy"
                      decoding="async"
                      className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-25 blur-xl"
                    />
                    <img
                      src={photo.signedUrl}
                      alt={`Fortschritt ${photo.taken_at}`}
                      loading="lazy"
                      decoding="async"
                      className="relative z-10 h-full w-full object-contain p-1"
                    />
                  </>
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-slate-400">
                    Kein Bild
                  </div>
                )}
                <button
                  type="button"
                  disabled={deletingId === photo.id}
                  onClick={() => handleDelete(photo)}
                  className="absolute right-2 top-2 z-20 rounded-lg bg-slate-900/70 p-1.5 text-white opacity-90 transition hover:bg-rose-600"
                  title="Foto löschen"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
                <span className="absolute bottom-2 left-2 z-20 rounded-full bg-slate-900/75 px-2.5 py-0.5 text-[11px] font-medium text-white">
                  {POSE_LABELS[photo.pose]}
                </span>
              </div>
              <div className="p-2.5 text-xs">
                <p className="font-semibold">
                  {new Date(photo.taken_at).toLocaleDateString('de-DE')}
                </p>
                <p className="mt-0.5 text-slate-500 dark:text-slate-400">
                  {photo.weight_kg != null ? `${photo.weight_kg.toFixed(1)} kg` : 'Ohne Gewicht'}
                  {photo.body_fat_pct != null ? ` · ${photo.body_fat_pct.toFixed(1)}% KFA` : ''}
                </p>
                {photo.notes && (
                  <p className="mt-1 line-clamp-2 text-[11px] text-slate-500 dark:text-slate-400">
                    {photo.notes}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Upload-Modal */}
      {showUpload && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold">Fortschrittsfoto hochladen</h3>
              <button
                type="button"
                onClick={() => setShowUpload(false)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <label className="flex cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-4 text-center transition hover:border-teal-500 dark:border-slate-700 dark:bg-slate-800/40">
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt="Vorschau"
                    className="max-h-56 rounded-xl object-contain"
                  />
                ) : (
                  <div className="py-6">
                    <Camera className="mx-auto mb-2 h-7 w-7 text-teal-600" />
                    <span className="text-sm font-semibold">Foto auswählen oder aufnehmen</span>
                    <p className="mt-1 text-xs text-slate-500">
                      Wird automatisch komprimiert & privat in deinem Tresor gespeichert
                    </p>
                  </div>
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium">Datum</label>
                  <input
                    type="date"
                    value={takenAt}
                    onChange={(e) => setTakenAt(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">Ansicht</label>
                  <select
                    value={pose}
                    onChange={(e) => setPose(e.target.value as PhotoPose)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  >
                    {(Object.keys(POSE_LABELS) as PhotoPose[]).map((key) => (
                      <option key={key} value={key}>
                        {POSE_LABELS[key]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium">Gewicht (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={weightInput}
                    onChange={(e) => setWeightInput(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">RENPHO-KFA (%) opt.</label>
                  <input
                    type="number"
                    step="0.1"
                    value={bodyFatInput}
                    onChange={(e) => setBodyFatInput(e.target.value)}
                    placeholder="optional"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium">
                  Eigene Beobachtung / Notiz (optional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="z. B. Morgens bei Tageslicht, Startpunkt"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowUpload(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300"
                >
                  Abbrechen
                </button>
                <button
                  type="submit"
                  disabled={uploading || !selectedFile}
                  className="rounded-xl bg-teal-600 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
                >
                  {uploading ? 'Lade hoch...' : 'Privat speichern'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
