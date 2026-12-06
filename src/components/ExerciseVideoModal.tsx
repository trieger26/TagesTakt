import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ExternalLink,
  Loader2,
  PlayCircle,
  Search,
  Sparkles,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { EQUIPMENT_META, MUSCLE_GROUP_META } from '../lib/exerciseLibrary';
import {
  buildYouTubeEmbedUrl,
  buildYouTubeSearchUrl,
  extractYouTubeVideoId,
} from '../lib/training';
import { searchYouTubeVideos } from '../lib/youtubeSearchClient';
import type { MotivationLink } from '../types/motivation';
import type {
  ExerciseCatalogItem,
  NewTrainingExerciseRecord,
  YouTubeSearchVideo,
} from '../types/training';
import { ExerciseIllustration } from './ExerciseIllustration';

interface ExerciseVideoModalProps {
  exercise: ExerciseCatalogItem;
  motivationLinks: MotivationLink[];
  onClose: () => void;
  onSaveExerciseOverride: (
    payload: NewTrainingExerciseRecord,
    existingId?: string | null,
  ) => Promise<unknown>;
  onDeleteExerciseRecord?: (recordId: string) => Promise<void>;
  onSaveAndPlayParallel?: (video: {
    videoId: string;
    creator: string | null;
    startSeconds: number;
  }) => void;
}

export function ExerciseVideoModal({
  exercise,
  motivationLinks,
  onClose,
  onSaveExerciseOverride,
  onDeleteExerciseRecord,
  onSaveAndPlayParallel,
}: ExerciseVideoModalProps) {
  const [videoUrl, setVideoUrl] = useState(exercise.video_url ?? '');
  const [videoCreator, setVideoCreator] = useState(exercise.video_creator ?? '');
  const [startSeconds, setStartSeconds] = useState(exercise.video_start_seconds ?? 0);
  const [customNotes, setCustomNotes] = useState(exercise.notes ?? '');

  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchProviderHint, setSearchProviderHint] = useState<string | null>(null);
  const [searchResults, setSearchResults] = useState<YouTubeSearchVideo[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  // Deduplizierte Influencer aus dem Motivations-Board (Phase 1.5), YouTube zuerst
  const influencers = useMemo(() => {
    const seen = new Set<string>();
    const list: Array<{ name: string; url: string; platform: MotivationLink['platform'] }> = [];
    const sorted = [...motivationLinks].sort((a, b) => {
      const aScore = (a.platform === 'youtube' ? 2 : 0) + (a.category === 'workout' ? 1 : 0);
      const bScore = (b.platform === 'youtube' ? 2 : 0) + (b.category === 'workout' ? 1 : 0);
      return bScore - aScore;
    });
    for (const link of sorted) {
      const name = link.creator_name.trim();
      if (!name) continue;
      const key = name.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      list.push({ name, url: link.url, platform: link.platform });
    }
    return list;
  }, [motivationLinks]);

  const activeVideoId = extractYouTubeVideoId(videoUrl);
  const muscleMeta = MUSCLE_GROUP_META[exercise.muscle_group];
  const equipMeta = EQUIPMENT_META[exercise.equipment];

  async function runSearch(mode: 'exercise' | 'influencer', creator?: { name: string; url: string }) {
    setSearching(true);
    setSearchError(null);
    setSearchResults([]);
    try {
      const res = await searchYouTubeVideos({
        query: exercise.name.replace(/\([^)]*\)/g, '').trim(),
        mode,
        creatorName: creator?.name,
        creatorUrl: creator?.url,
        preferredCreators:
          mode === 'exercise'
            ? influencers.map((inf) => ({ name: inf.name, url: inf.url }))
            : undefined,
        limit: 6,
      });
      setSearchResults(res.videos);
      setSearchProviderHint(res.providerHint);
      if (res.videos.length === 0) {
        setSearchError(
          creator
            ? `Bei ${creator.name} wurden direkt keine Treffer gefunden – nutze den 1-Klick-YouTube-Button darunter.`
            : 'Keine direkten Treffer gefunden – nutze den 1-Klick-YouTube-Button darunter.',
        );
      }
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : 'Suche fehlgeschlagen.');
    } finally {
      setSearching(false);
    }
  }

  async function handleSave(playParallelAfter = false) {
    setSaving(true);
    setSaveMessage(null);
    try {
      const payload: NewTrainingExerciseRecord = {
        builtin_key: exercise.isBuiltin ? exercise.key : null,
        name: exercise.name,
        muscle_group: exercise.muscle_group,
        secondary_muscles: exercise.secondary_muscles,
        equipment: exercise.equipment,
        location: exercise.location,
        tracking_type: exercise.tracking_type,
        default_met: exercise.default_met,
        cues: exercise.cues,
        common_mistakes: exercise.common_mistakes,
        video_url: videoUrl.trim() || null,
        video_creator: videoCreator.trim() || null,
        video_start_seconds: Math.max(0, Math.floor(startSeconds || 0)),
        illustration_key: exercise.illustration_key,
        notes: customNotes.trim() || null,
      };
      await onSaveExerciseOverride(payload, exercise.recordId);
      setSaveMessage('Ausführungsvideo & Notizen gespeichert!');
      if (playParallelAfter && activeVideoId && onSaveAndPlayParallel) {
        onSaveAndPlayParallel({
          videoId: activeVideoId,
          creator: videoCreator.trim() || null,
          startSeconds: Math.max(0, Math.floor(startSeconds || 0)),
        });
        onClose();
      }
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : 'Speichern fehlgeschlagen.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-xs sm:p-5">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 p-4 sm:p-5 dark:border-slate-800">
          <div className="flex items-center gap-3.5">
            <ExerciseIllustration
              illustrationKey={exercise.illustration_key}
              muscleGroup={exercise.muscle_group}
              size="md"
            />
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${muscleMeta.badgeClass}`}>
                  {muscleMeta.label}
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {equipMeta.label}
                </span>
              </div>
              <h3 className="mt-1 text-base font-bold text-slate-900 sm:text-lg dark:text-white">
                {exercise.name}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label="Schließen"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollbarer Inhalt */}
        <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-5">
          {/* Eingebettetes Mini-Ausführungsvideo */}
          {activeVideoId ? (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-black shadow-xs dark:border-slate-700">
              <div className="aspect-video w-full">
                <iframe
                  src={buildYouTubeEmbedUrl(activeVideoId, startSeconds)}
                  title={`Ausführungsvideo: ${exercise.name}`}
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
              {videoCreator && (
                <div className="flex items-center justify-between bg-slate-900 px-3.5 py-2 text-xs text-slate-200">
                  <span>Vorführung von: <strong>{videoCreator}</strong></span>
                  <a
                    href={videoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-emerald-400 hover:underline"
                  >
                    Auf YouTube <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-4 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-800/40 dark:text-slate-300">
              <Video className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <p>
                Noch kein Mini-Ausführungsvideo hinterlegt. Durchsuche unten deine{' '}
                <strong>Vorbilder/Influencer</strong> oder YouTube und speichere dein Lieblingsvideo
                direkt an dieser Übung!
              </p>
            </div>
          )}

          {/* Technik-Hinweise (Cues) & Häufige Fehler */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-emerald-200/70 bg-emerald-50/60 p-3.5 dark:border-emerald-900/50 dark:bg-emerald-950/20">
              <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">
                <Check className="h-4 w-4" /> Worauf du achten solltest
              </h4>
              <ul className="mt-2 space-y-1.5 text-xs text-slate-700 dark:text-slate-200">
                {exercise.cues.length > 0 ? (
                  exercise.cues.map((cue, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-0.5 font-bold text-emerald-600 dark:text-emerald-400">
                        {idx + 1}.
                      </span>
                      <span>{cue}</span>
                    </li>
                  ))
                ) : (
                  <li className="text-slate-500">Kontrollierte, saubere Ausführung über vollen Radius.</li>
                )}
              </ul>
            </div>

            <div className="rounded-2xl border border-amber-200/70 bg-amber-50/60 p-3.5 dark:border-amber-900/50 dark:bg-amber-950/20">
              <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-amber-800 dark:text-amber-300">
                <AlertTriangle className="h-4 w-4" /> Häufige Fehler vermeiden
              </h4>
              <ul className="mt-2 space-y-1.5 text-xs text-slate-700 dark:text-slate-200">
                {exercise.common_mistakes.length > 0 ? (
                  exercise.common_mistakes.map((mistake, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-0.5 text-amber-600 dark:text-amber-400">•</span>
                      <span>{mistake}</span>
                    </li>
                  ))
                ) : (
                  <li className="text-slate-500">Schwung vermeiden und sauber atmen.</li>
                )}
              </ul>
            </div>
          </div>

          {/* Influencer- & YouTube-Suche */}
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-800/30">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200">
                <Sparkles className="h-4 w-4 text-amber-500" />
                Mini-Ausführungsvideo finden (Influencer & YouTube)
              </h4>
              <a
                href={buildYouTubeSearchUrl(`${exercise.name} Ausführung Technik`)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline dark:text-emerald-400"
              >
                Auf YouTube öffnen <ExternalLink className="h-3 w-3" />
              </a>
            </div>

            {/* Primäre Smart-Suche (Vorbilder zuerst, sonst allgemeine Treffer) + gezielte Vorbild-Buttons */}
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                disabled={searching}
                onClick={() => runSearch('exercise')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-2xs hover:bg-emerald-700 disabled:opacity-50"
              >
                {searching ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                <span>
                  {influencers.length > 0
                    ? 'Video suchen (Vorbilder zuerst)'
                    : 'Auf YouTube suchen'}
                </span>
              </button>

              {influencers.map((inf) => (
                <button
                  key={inf.name}
                  type="button"
                  disabled={searching}
                  onClick={() => runSearch('influencer', { name: inf.name, url: inf.url })}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 shadow-2xs hover:bg-rose-50 disabled:opacity-50 dark:border-rose-900/60 dark:bg-slate-900 dark:text-rose-300 dark:hover:bg-rose-950/40"
                >
                  <Search className="h-3.5 w-3.5" />
                  <span>Nur bei {inf.name}</span>
                </button>
              ))}
            </div>

            {influencers.length === 0 && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Tipp: Wenn du im Tab <strong>Motivation</strong> deine Lieblings-Fitness-Influencer
                speicherst, erscheinen sie hier automatisch als 1-Klick-Suchbuttons!
              </p>
            )}

            {searchError && (
              <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                {searchError}
              </p>
            )}

            {searchResults.length > 0 && (
              <div className="space-y-2">
                {searchProviderHint && (
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Treffer ({searchProviderHint}) – zum Übernehmen antippen:
                  </p>
                )}
                <div className="grid gap-2 sm:grid-cols-2">
                  {searchResults.map((v) => (
                    <button
                      key={v.videoId}
                      type="button"
                      onClick={() => {
                        setVideoUrl(v.url);
                        setVideoCreator(v.channelName);
                        setStartSeconds(0);
                      }}
                      className={`flex items-start gap-2.5 rounded-xl border p-2 text-left transition ${
                        activeVideoId === v.videoId
                          ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30'
                          : 'border-slate-200 bg-white hover:border-emerald-300 dark:border-slate-700 dark:bg-slate-900'
                      }`}
                    >
                      <div className="relative h-14 w-24 shrink-0 overflow-hidden rounded-lg bg-slate-900">
                        <img
                          src={v.thumbnailUrl}
                          alt={v.title}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover"
                        />
                        {v.durationLabel && (
                          <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1 text-[10px] font-semibold text-white">
                            {v.durationLabel}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        {v.isPreferredCreator && (
                          <span className="mb-0.5 inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950/80 dark:text-amber-300">
                            ★ Dein Vorbild
                          </span>
                        )}
                        <p className="line-clamp-2 text-xs font-semibold text-slate-800 dark:text-slate-100">
                          {v.title}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                          {v.channelName}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Direkte Video-URL, Creator, Start-Sekunde & eigene Notiz */}
            <div className="grid gap-2.5 pt-2 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  YouTube-Video / Shorts URL
                </label>
                <input
                  type="url"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=... oder Shorts-Link"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  Start ab (Sek.)
                </label>
                <input
                  type="number"
                  min={0}
                  max={7200}
                  value={startSeconds}
                  onChange={(e) => setStartSeconds(Number(e.target.value) || 0)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  Influencer / Kanal (optional)
                </label>
                <input
                  type="text"
                  value={videoCreator}
                  onChange={(e) => setVideoCreator(e.target.value)}
                  placeholder="z. B. Sascha Huber, Coach Stef, Jeff Nippard"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  Persönliche Geräte-/Technik-Notiz
                </label>
                <input
                  type="text"
                  value={customNotes}
                  onChange={(e) => setCustomNotes(e.target.value)}
                  placeholder="z. B. Sitzhöhe 4, Griff eng"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
            </div>
          </div>

          {saveMessage && (
            <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
              ✓ {saveMessage}
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-3 sm:px-5 dark:border-slate-800">
          <div className="flex items-center gap-2">
            {exercise.recordId && onDeleteExerciseRecord && (
              <button
                type="button"
                disabled={saving}
                onClick={async () => {
                  setSaving(true);
                  try {
                    await onDeleteExerciseRecord(exercise.recordId!);
                    onClose();
                  } finally {
                    setSaving(false);
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{exercise.isBuiltin ? 'Video & Notiz löschen' : 'Übung löschen'}</span>
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Schließen
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave(false)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <PlayCircle className="h-4 w-4" />}
              <span>Speichern</span>
            </button>
            {activeVideoId && onSaveAndPlayParallel && (
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                <Video className="h-4 w-4" />
                <span>Speichern & parallel starten</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
