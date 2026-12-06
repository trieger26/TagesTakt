import { useEffect, useState, type ChangeEvent, type ClipboardEvent, type FormEvent } from 'react';
import {
  ClipboardPaste,
  ExternalLink,
  Flame,
  ImagePlus,
  Loader2,
  Pencil,
  Pin,
  PinOff,
  Plus,
  Shuffle,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  PLATFORM_META,
  detectPlatform,
  extractYouTubeThumbnail,
  normalizeUrl,
} from '../lib/motivation';
import { downloadPreviewImageAsFile, fetchLinkPreview } from '../lib/linkPreviewClient';
import { pickRandomOtherImage } from '../lib/linkPreviewCore';
import type {
  MotivationCategory,
  MotivationLink,
  NewMotivationLink,
} from '../types/motivation';

interface MotivationLinksPanelProps {
  links: MotivationLink[];
  onAdd: (link: NewMotivationLink, imageFile?: File | null) => Promise<void>;
  onUpdate: (
    existing: MotivationLink,
    patch: Partial<NewMotivationLink>,
    imageFile?: File | null,
  ) => Promise<void>;
  onShuffleImage: (link: MotivationLink) => Promise<{ ok: boolean; message?: string }>;
  onTogglePin: (id: string, isPinned: boolean) => Promise<void>;
  onDelete: (link: MotivationLink) => Promise<void>;
}

export function MotivationLinksPanel({
  links,
  onAdd,
  onUpdate,
  onShuffleImage,
  onTogglePin,
  onDelete,
}: MotivationLinksPanelProps) {
  const [filter, setFilter] = useState<'all' | MotivationCategory>('all');
  const [showModal, setShowModal] = useState(false);
  const [editingLink, setEditingLink] = useState<MotivationLink | null>(null);

  const [urlInput, setUrlInput] = useState('');
  const [title, setTitle] = useState('');
  const [creatorName, setCreatorName] = useState('');
  const [category, setCategory] = useState<MotivationCategory>('transformation');
  const [whyItMotivates, setWhyItMotivates] = useState('');
  const [isPinned, setIsPinned] = useState(true);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [fetchedRemoteImageUrl, setFetchedRemoteImageUrl] = useState<string | null>(null);
  const [imageCandidates, setImageCandidates] = useState<string[]>([]);

  const [fetchingPreview, setFetchingPreview] = useState(false);
  const [previewHint, setPreviewHint] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Für 1-Klick-Shuffle direkt auf der Vorbild-Karte
  const [shufflingCardId, setShufflingCardId] = useState<string | null>(null);
  const [cardNotice, setCardNotice] = useState<{ id: string; text: string } | null>(null);

  useEffect(() => {
    return () => {
      if (imagePreviewUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(imagePreviewUrl);
      }
    };
  }, [imagePreviewUrl]);

  const filteredLinks =
    filter === 'all' ? links : links.filter((l) => l.category === filter);

  const normalizedPreviewUrl = normalizeUrl(urlInput);
  const detectedPlatform = normalizedPreviewUrl ? detectPlatform(normalizedPreviewUrl) : 'other';
  const autoYouTubeThumb = normalizedPreviewUrl
    ? extractYouTubeThumbnail(normalizedPreviewUrl)
    : null;

  const effectivePreview =
    imagePreviewUrl ||
    (fetchedRemoteImageUrl
      ? `/api/image-proxy?url=${encodeURIComponent(fetchedRemoteImageUrl)}`
      : null) ||
    autoYouTubeThumb;

  function openCreateModal() {
    setEditingLink(null);
    setUrlInput('');
    setTitle('');
    setCreatorName('');
    setCategory('transformation');
    setWhyItMotivates('');
    setIsPinned(true);
    setImageFile(null);
    setImagePreviewUrl(null);
    setFetchedRemoteImageUrl(null);
    setImageCandidates([]);
    setPreviewHint(null);
    setError(null);
    setShowModal(true);
  }

  function openEditModal(link: MotivationLink) {
    setEditingLink(link);
    setUrlInput(link.url);
    setTitle(link.title);
    setCreatorName(link.creator_name);
    setCategory(link.category);
    setWhyItMotivates(link.why_it_motivates ?? '');
    setIsPinned(link.is_pinned);
    setImageFile(null);
    setImagePreviewUrl(link.resolvedThumbnailUrl ?? link.thumbnail_url ?? null);
    setFetchedRemoteImageUrl(null);
    setImageCandidates([]);
    setPreviewHint(null);
    setError(null);
    setShowModal(true);
  }

  function applySelectedFile(file: File) {
    if (imagePreviewUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(imagePreviewUrl);
    }
    setImageFile(file);
    setImagePreviewUrl(URL.createObjectURL(file));
    setFetchedRemoteImageUrl(null);
    setPreviewHint('Eigenes Bild übernommen.');
    setError(null);
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) applySelectedFile(file);
  }

  function handlePaste(event: ClipboardEvent<HTMLDivElement>) {
    const items = event.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith('image/')) {
        const blob = items[i].getAsFile();
        if (blob) {
          event.preventDefault();
          applySelectedFile(blob);
          return;
        }
      }
    }
  }

  async function runAutoFetch(rawUrl: string, pickRandom = false) {
    const cleanUrl = normalizeUrl(rawUrl);
    if (!cleanUrl || !cleanUrl.includes('.')) return;

    setFetchingPreview(true);
    setPreviewHint(null);
    setError(null);
    try {
      const meta = await fetchLinkPreview(cleanUrl);
      if (meta.title && !title.trim()) {
        setTitle(meta.title);
      }
      if (meta.creatorName && !creatorName.trim()) {
        setCreatorName(meta.creatorName);
      }

      const candidates = meta.imageCandidates;
      setImageCandidates(candidates);

      if (candidates.length > 0) {
        const chosen = pickRandom
          ? pickRandomOtherImage(candidates, [fetchedRemoteImageUrl])
          : meta.imageUrl ?? candidates[0];
        setFetchedRemoteImageUrl(chosen);
        setImageFile(null);
        setImagePreviewUrl(null);
        setPreviewHint(
          candidates.length > 1
            ? `${candidates.length} Bilder von dieser Quelle gefunden – per Zufalls-Button wechseln!`
            : 'Bild & Infos automatisch vom Link geladen!',
        );
      } else if (meta.blockedByLoginWall) {
        setPreviewHint(
          'Diese Plattform verlangt für das Bild leider einen Login – wähle einfach ein Bild oder drücke Strg+V.',
        );
      } else {
        setPreviewHint(
          'Kein automatisches Profilbild gefunden – du kannst jederzeit ein Bild wählen oder per Strg+V einfügen.',
        );
      }
    } finally {
      setFetchingPreview(false);
    }
  }

  async function handleModalShuffle() {
    if (imageCandidates.length > 1) {
      const next = pickRandomOtherImage(imageCandidates, [fetchedRemoteImageUrl]);
      if (next) {
        setFetchedRemoteImageUrl(next);
        setImageFile(null);
        setImagePreviewUrl(null);
        setPreviewHint(
          `Zufälliges anderes Bild ausgewählt (${imageCandidates.length} Bilder verfügbar).`,
        );
        return;
      }
    }

    if (urlInput.trim()) {
      await runAutoFetch(urlInput, true);
    } else {
      setPreviewHint('Füge oben zuerst einen Link ein, aus dem ein zufälliges Bild geholt werden soll.');
    }
  }

  async function handleCardShuffle(link: MotivationLink) {
    setShufflingCardId(link.id);
    setCardNotice(null);
    try {
      const res = await onShuffleImage(link);
      if (!res.ok && res.message) {
        setCardNotice({ id: link.id, text: res.message });
      }
    } finally {
      setShufflingCardId(null);
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!title.trim()) {
      setError('Bitte gib einen Namen oder Titel für dein Vorbild ein.');
      return;
    }

    const cleanUrl = urlInput.trim() ? normalizeUrl(urlInput) : '';
    const platform = cleanUrl ? detectPlatform(cleanUrl) : 'other';

    setSaving(true);
    setError(null);
    try {
      let fileToUpload = imageFile;
      if (!fileToUpload && fetchedRemoteImageUrl) {
        fileToUpload = await downloadPreviewImageAsFile(fetchedRemoteImageUrl);
      }

      const fallbackThumb = fileToUpload
        ? null
        : fetchedRemoteImageUrl ??
          (editingLink
            ? editingLink.thumbnail_url
            : cleanUrl
              ? extractYouTubeThumbnail(cleanUrl)
              : null);

      if (editingLink) {
        await onUpdate(
          editingLink,
          {
            title: title.trim(),
            creator_name: creatorName.trim(),
            platform,
            url: cleanUrl,
            category,
            why_it_motivates: whyItMotivates.trim() || null,
            thumbnail_url: fallbackThumb,
            is_pinned: isPinned,
          },
          fileToUpload,
        );
      } else {
        await onAdd(
          {
            title: title.trim(),
            creator_name: creatorName.trim(),
            platform,
            url: cleanUrl,
            category,
            why_it_motivates: whyItMotivates.trim() || null,
            thumbnail_url: fallbackThumb,
            is_pinned: isPinned,
          },
          fileToUpload,
        );
      }
      setShowModal(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Vorbild konnte nicht gespeichert werden.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-purple-50 text-purple-600 dark:bg-purple-950/70 dark:text-purple-400">
            <Flame className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold">Vorbilder- & Influencer-Board</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Link einfügen oder per Würfel-Button jederzeit ein anderes zufälliges Bild von diesem
              Profil holen
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-1.5 rounded-2xl bg-purple-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-purple-700"
        >
          <Plus className="h-4 w-4" />
          Vorbild hinzufügen
        </button>
      </div>

      {/* Kategorie-Filter */}
      <div className="mb-4 flex flex-wrap gap-1.5">
        {[
          { id: 'all' as const, label: 'Alle' },
          ...(Object.keys(CATEGORY_LABELS) as MotivationCategory[]).map((key) => ({
            id: key,
            label: CATEGORY_LABELS[key],
          })),
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilter(item.id)}
            className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
              filter === item.id
                ? 'bg-purple-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {filteredLinks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center dark:border-slate-700 dark:bg-slate-800/30">
          <Flame className="mx-auto mb-2 h-8 w-8 text-slate-400" />
          <p className="text-sm font-semibold">Noch keine Vorbilder in dieser Kategorie</p>
          <p className="mx-auto mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
            Füge einfach den Link zu einem YouTube-Kanal, Video, TikTok oder Profil ein – die App
            holt sich das Bild automatisch!
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredLinks.map((link) => {
            const thumb = link.resolvedThumbnailUrl || link.thumbnail_url;
            const isShuffling = shufflingCardId === link.id;
            return (
              <div
                key={link.id}
                className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-slate-50/60 transition hover:shadow-md dark:border-slate-800 dark:bg-slate-800/40"
              >
                <div>
                  {thumb ? (
                    <div className="relative h-56 overflow-hidden bg-slate-900/5 dark:bg-slate-950">
                      <img
                        src={thumb}
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                        decoding="async"
                        className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-30 blur-xl"
                      />
                      <img
                        src={thumb}
                        alt={link.title}
                        loading="lazy"
                        decoding="async"
                        className="relative z-10 h-full w-full object-contain p-1.5 transition duration-300 group-hover:scale-[1.03]"
                      />
                      <span
                        className={`absolute left-2.5 top-2.5 z-20 rounded-full px-2.5 py-0.5 text-[11px] font-semibold shadow-xs ${
                          PLATFORM_META[link.platform].badgeClass
                        }`}
                      >
                        {PLATFORM_META[link.platform].label}
                      </span>

                      {link.url && (
                        <button
                          type="button"
                          disabled={isShuffling}
                          onClick={() => void handleCardShuffle(link)}
                          className="absolute right-2.5 top-2.5 z-20 inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-slate-800 shadow-xs transition hover:bg-white disabled:opacity-60"
                          title="Anderes zufälliges Bild von diesem Profil holen"
                        >
                          {isShuffling ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-purple-600" />
                          ) : (
                            <Shuffle className="h-3.5 w-3.5 text-purple-600" />
                          )}
                          <span>Anderes Bild</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="flex h-32 flex-col items-center justify-center gap-2 bg-gradient-to-br from-purple-50 to-indigo-50 px-4 text-center dark:from-purple-950/40 dark:to-slate-900">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          PLATFORM_META[link.platform].badgeClass
                        }`}
                      >
                        {PLATFORM_META[link.platform].label}
                      </span>
                      <button
                        type="button"
                        onClick={() => openEditModal(link)}
                        className="inline-flex items-center gap-1 rounded-lg bg-white/90 px-2.5 py-1 text-xs font-medium text-purple-700 shadow-2xs hover:bg-white dark:bg-slate-800 dark:text-purple-300"
                      >
                        <ImagePlus className="h-3.5 w-3.5" />
                        Bild laden / hinzufügen
                      </button>
                    </div>
                  )}

                  <div className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold leading-snug">{link.title}</h3>
                        {link.creator_name && (
                          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                            {link.creator_name}
                          </p>
                        )}
                      </div>
                      <span className="shrink-0 text-[11px] text-slate-400">
                        {CATEGORY_LABELS[link.category]}
                      </span>
                    </div>
                    {link.why_it_motivates && (
                      <p className="mt-2 text-xs italic leading-relaxed text-slate-600 dark:text-slate-300">
                        „{link.why_it_motivates}“
                      </p>
                    )}
                    {cardNotice?.id === link.id && (
                      <p className="mt-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                        {cardNotice.text}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-slate-200/80 px-4 py-2.5 dark:border-slate-800">
                  {link.url ? (
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-600 hover:underline dark:text-purple-400"
                    >
                      <span>Profil / Video öffnen</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : (
                    <span className="text-xs text-slate-400">Motivationsbild</span>
                  )}

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(link)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-white"
                      title="Bearbeiten / Bild ändern"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void onTogglePin(link.id, !link.is_pinned)}
                      className={`rounded-lg p-1.5 transition ${
                        link.is_pinned
                          ? 'bg-purple-100 text-purple-700 dark:bg-purple-950/70 dark:text-purple-300'
                          : 'text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-700'
                      }`}
                      title={
                        link.is_pinned
                          ? 'Vom Dashboard-Spotlight lösen'
                          : 'Als Dashboard-Spotlight anpinnen'
                      }
                    >
                      {link.is_pinned ? (
                        <Pin className="h-3.5 w-3.5" />
                      ) : (
                        <PinOff className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDelete(link)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                      title="Löschen"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal: Vorbild hinzufügen / bearbeiten */}
      {showModal && (
        <div
          onPaste={handlePaste}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold">
                {editingLink ? 'Vorbild bearbeiten' : 'Neues Motivations-Vorbild'}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* 1. Link einfügen -> Bild & Infos automatisch holen */}
              <div>
                <label className="mb-1 block text-xs font-medium">
                  1. Profil- oder Video-Link einfügen
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={urlInput}
                    onChange={(e) => {
                      setUrlInput(e.target.value);
                      setImageCandidates([]);
                    }}
                    onPaste={(e) => {
                      const pasted = e.clipboardData.getData('text');
                      if (
                        pasted &&
                        /^https?:\/\/|www\.|youtube|youtu\.be|instagram|tiktok/i.test(pasted)
                      ) {
                        window.setTimeout(() => void runAutoFetch(pasted, false), 50);
                      }
                    }}
                    placeholder="https://youtube.com/@... oder tiktok.com/..."
                    className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                  <button
                    type="button"
                    disabled={!urlInput.trim() || fetchingPreview}
                    onClick={() => void runAutoFetch(urlInput, false)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-purple-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-purple-700 disabled:opacity-50"
                    title="Bild & Namen automatisch vom Link abrufen"
                  >
                    {fetchingPreview ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Sparkles className="h-4 w-4" />
                    )}
                    <span>Bild holen</span>
                  </button>
                </div>
                {urlInput.trim() && (
                  <p className="mt-1 text-[11px] text-slate-500">
                    Plattform: <strong>{PLATFORM_META[detectedPlatform].label}</strong>
                    {previewHint ? ` · ${previewHint}` : ''}
                  </p>
                )}
              </div>

              {/* 2. Automatische Bild-Vorschau + Zufalls-Button */}
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label className="text-xs font-medium">2. Vorschau-Bild</label>
                  <button
                    type="button"
                    disabled={fetchingPreview || (!urlInput.trim() && imageCandidates.length === 0)}
                    onClick={() => void handleModalShuffle()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-purple-200 bg-purple-50 px-2.5 py-1 text-[11px] font-semibold text-purple-700 transition hover:bg-purple-100 disabled:opacity-45 dark:border-purple-800 dark:bg-purple-950/50 dark:text-purple-300"
                  >
                    {fetchingPreview ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Shuffle className="h-3.5 w-3.5" />
                    )}
                    <span>Zufälliges anderes Bild</span>
                  </button>
                </div>

                <label className="flex cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-purple-300 bg-purple-50/40 p-3 text-center transition hover:border-purple-500 dark:border-purple-800/70 dark:bg-purple-950/20">
                  {fetchingPreview ? (
                    <div className="flex flex-col items-center py-8 text-purple-600 dark:text-purple-400">
                      <Loader2 className="mb-2 h-7 w-7 animate-spin" />
                      <span className="text-xs font-medium">Hole Bilder vom Profil...</span>
                    </div>
                  ) : effectivePreview ? (
                    <div className="relative w-full">
                      <img
                        src={effectivePreview}
                        alt="Vorschau"
                        className="max-h-60 w-full rounded-xl bg-slate-900/5 object-contain p-1 dark:bg-slate-950"
                      />
                      <span className="mt-2 inline-block text-[11px] font-medium text-purple-700 dark:text-purple-300">
                        Eigenes Bild wählen / Strg+V – oder oben auf „Zufälliges anderes Bild“
                      </span>
                    </div>
                  ) : (
                    <div className="py-5">
                      <div className="mx-auto mb-2 flex items-center justify-center gap-2 text-purple-600 dark:text-purple-400">
                        <ImagePlus className="h-6 w-6" />
                        <ClipboardPaste className="h-5 w-5" />
                      </div>
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                        Link oben einfügen → Bild lädt automatisch
                      </p>
                      <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                        Oder eigenes Bild wählen / Screenshot mit Strg+V einfügen.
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
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium">Name / Titel des Vorbilds *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Wird vom Link vorgeschlagen oder frei eingeben"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium">Handle / Kanal</label>
                  <input
                    type="text"
                    value={creatorName}
                    onChange={(e) => setCreatorName(e.target.value)}
                    placeholder="z. B. @name"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">Kategorie</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as MotivationCategory)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  >
                    {(Object.keys(CATEGORY_LABELS) as MotivationCategory[]).map((key) => (
                      <option key={key} value={key}>
                        {CATEGORY_LABELS[key]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium">
                  Warum motiviert mich diese Person?
                </label>
                <input
                  type="text"
                  value={whyItMotivates}
                  onChange={(e) => setWhyItMotivates(e.target.value)}
                  placeholder="z. B. Starke Figur, alltagstaugliche Rezepte & gute Laune"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={isPinned}
                  onChange={(e) => setIsPinned(e.target.checked)}
                  className="rounded accent-purple-600"
                />
                <span>Bild im Motivations-Spotlight auf der Übersicht rotieren lassen</span>
              </label>

              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300"
                >
                  Abbrechen
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-purple-600 px-5 py-2 text-sm font-semibold text-white hover:bg-purple-700 disabled:opacity-50"
                >
                  {saving
                    ? 'Speichere...'
                    : editingLink
                      ? 'Änderungen speichern'
                      : 'Vorbild speichern'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
