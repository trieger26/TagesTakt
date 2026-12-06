import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  Link2,
  Loader2,
  Music2,
  Plus,
  Search,
  Trash2,
  Volume2,
} from 'lucide-react';
import { buildYouTubeSearchUrl, extractYouTubeVideoId } from '../lib/training';
import { searchYouTubeVideos } from '../lib/youtubeSearchClient';
import type {
  NewWorkoutPlaylist,
  WorkoutPlaylist,
  WorkoutPlaylistTrack,
  YouTubeSearchVideo,
} from '../types/training';

interface WorkoutPlaylistPanelProps {
  playlists: WorkoutPlaylist[];
  activePlaylistId: string | null;
  onSelectActivePlaylist: (playlistId: string) => void;
  onSavePlaylist: (
    data: NewWorkoutPlaylist,
    existingId?: string | null,
  ) => Promise<WorkoutPlaylist>;
  onDeletePlaylist: (playlistId: string) => Promise<void>;
}

export function WorkoutPlaylistPanel({
  playlists,
  activePlaylistId,
  onSelectActivePlaylist,
  onSavePlaylist,
  onDeletePlaylist,
}: WorkoutPlaylistPanelProps) {
  const selected =
    playlists.find((p) => p.id === activePlaylistId) ?? playlists[0] ?? null;

  const [creatingNew, setCreatingNew] = useState(false);
  const [newName, setNewName] = useState('');
  const [newExternalUrl, setNewExternalUrl] = useState('');
  const [saving, setSaving] = useState(false);

  const [songQuery, setSongQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchResults, setSearchResults] = useState<YouTubeSearchVideo[]>([]);

  const [manualUrl, setManualUrl] = useState('');
  const [manualTitle, setManualTitle] = useState('');
  const [confirmDeletePlaylistId, setConfirmDeletePlaylistId] = useState<string | null>(null);

  async function handleCreatePlaylist(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    setSaving(true);
    try {
      const created = await onSavePlaylist({
        name: newName.trim(),
        description: null,
        external_url: newExternalUrl.trim() || null,
        master_volume: 80,
        auto_duck_on_voice: true,
        tracks: [],
      });
      onSelectActivePlaylist(created.id);
      setNewName('');
      setNewExternalUrl('');
      setCreatingNew(false);
    } finally {
      setSaving(false);
    }
  }

  async function handleSearchSongs(e: React.FormEvent) {
    e.preventDefault();
    if (!songQuery.trim()) return;
    setSearching(true);
    setSearchError(null);
    setSearchResults([]);
    try {
      const res = await searchYouTubeVideos({
        query: songQuery.trim(),
        mode: 'music',
        limit: 8,
      });
      setSearchResults(res.videos);
      if (res.videos.length === 0) {
        setSearchError('Keine Songs gefunden – du kannst unten auch direkt einen YouTube-Link einfügen.');
      }
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : 'Song-Suche fehlgeschlagen.');
    } finally {
      setSearching(false);
    }
  }

  async function updateSelectedPlaylist(patch: Partial<NewWorkoutPlaylist>) {
    if (!selected) return;
    setSaving(true);
    try {
      await onSavePlaylist(
        {
          name: patch.name ?? selected.name,
          description: patch.description !== undefined ? patch.description : selected.description,
          external_url:
            patch.external_url !== undefined ? patch.external_url : selected.external_url,
          master_volume: patch.master_volume ?? selected.master_volume,
          auto_duck_on_voice: patch.auto_duck_on_voice ?? selected.auto_duck_on_voice,
          tracks: patch.tracks ?? selected.tracks,
        },
        selected.id,
      );
    } finally {
      setSaving(false);
    }
  }

  async function addSearchVideoAsTrack(video: YouTubeSearchVideo) {
    if (!selected) return;
    if (selected.tracks.some((t) => t.youtubeVideoId === video.videoId)) return;
    const nextTrack: WorkoutPlaylistTrack = {
      id: `trk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: video.title,
      artist: video.channelName || 'YouTube',
      youtubeVideoId: video.videoId,
      youtubeUrl: video.url,
      thumbnailUrl: video.thumbnailUrl,
      durationLabel: video.durationLabel,
      volumePct: 80,
    };
    await updateSelectedPlaylist({ tracks: [...selected.tracks, nextTrack] });
  }

  async function addManualTrack(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    const videoId = extractYouTubeVideoId(manualUrl);
    if (!videoId) {
      setSearchError('Bitte füge einen gültigen YouTube-Link ein (z. B. youtube.com/watch?v=...).');
      return;
    }
    setSearchError(null);
    const nextTrack: WorkoutPlaylistTrack = {
      id: `trk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: manualTitle.trim() || `YouTube-Song (${videoId})`,
      artist: 'YouTube',
      youtubeVideoId: videoId,
      youtubeUrl: `https://www.youtube.com/watch?v=${videoId}`,
      thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      durationLabel: null,
      volumePct: 80,
    };
    await updateSelectedPlaylist({ tracks: [...selected.tracks, nextTrack] });
    setManualUrl('');
    setManualTitle('');
  }

  async function moveTrack(index: number, delta: -1 | 1) {
    if (!selected) return;
    const target = index + delta;
    if (target < 0 || target >= selected.tracks.length) return;
    const copy = [...selected.tracks];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    await updateSelectedPlaylist({ tracks: copy });
  }

  async function removeTrack(trackId: string) {
    if (!selected) return;
    await updateSelectedPlaylist({
      tracks: selected.tracks.filter((t) => t.id !== trackId),
    });
  }

  async function updateTrackVolume(trackId: string, volumePct: number) {
    if (!selected) return;
    await updateSelectedPlaylist({
      tracks: selected.tracks.map((t) => (t.id === trackId ? { ...t, volumePct } : t)),
    });
  }

  return (
    <div className="space-y-5">
      {/* Kopfzeile & Playlist-Auswahl */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
            <Music2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            Trainings-Playlists (0 € · YouTube-Mini-Player)
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Suche Songs direkt nach Titel, gleiche die Lautstärke pro Song an und verknüpfe Playlists mit deinen Plänen.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreatingNew((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
        >
          <Plus className="h-4 w-4" />
          <span>Neue Playlist</span>
        </button>
      </div>

      {/* Neue Playlist anlegen */}
      {creatingNew && (
        <form
          onSubmit={handleCreatePlaylist}
          className="grid gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 sm:grid-cols-3 dark:border-emerald-900/50 dark:bg-emerald-950/20"
        >
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Playlist-Name (z. B. Gym Push Pump)"
            required
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
          />
          <input
            type="url"
            value={newExternalUrl}
            onChange={(e) => setNewExternalUrl(e.target.value)}
            placeholder="Optional: Spotify / YT Music Link"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
          />
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              Anlegen
            </button>
            <button
              type="button"
              onClick={() => setCreatingNew(false)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            >
              Abbrechen
            </button>
          </div>
        </form>
      )}

      {/* Playlist-Chips */}
      {playlists.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {playlists.map((pl) => {
            const isActive = selected?.id === pl.id;
            return (
              <button
                key={pl.id}
                type="button"
                onClick={() => onSelectActivePlaylist(pl.id)}
                className={`inline-flex items-center gap-2 rounded-2xl border px-3.5 py-2 text-xs font-semibold transition ${
                  isActive
                    ? 'border-emerald-500 bg-emerald-600 text-white shadow-xs'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                }`}
              >
                <Music2 className="h-3.5 w-3.5" />
                <span>{pl.name}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {pl.tracks.length}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {!selected ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white/70 p-8 text-center dark:border-slate-700 dark:bg-slate-900/60">
          <Music2 className="mx-auto h-8 w-8 text-emerald-500" />
          <p className="mt-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
            Noch keine Trainings-Playlist vorhanden
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Klicke oben auf „Neue Playlist“, suche deine Lieblingssongs und stelle für jeden Track eine einheitliche Lautstärke ein.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {/* Links: Song-Suche & Hinzufügen */}
          <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                Songs zu „{selected.name}“ hinzufügen
              </h4>
              {confirmDeletePlaylistId === selected.id ? (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={async () => {
                      await onDeletePlaylist(selected.id);
                      setConfirmDeletePlaylistId(null);
                    }}
                    className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-rose-700"
                  >
                    Ja, löschen
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeletePlaylistId(null)}
                    className="rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-500 dark:border-slate-700"
                  >
                    Nein
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeletePlaylistId(selected.id)}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Playlist löschen
                </button>
              )}
            </div>

            <form onSubmit={handleSearchSongs} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={songQuery}
                  onChange={(e) => setSongQuery(e.target.value)}
                  placeholder="Titel oder Interpret suchen (z. B. Linkin Park Numb, Gym Phonk)..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <button
                type="submit"
                disabled={searching}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900"
              >
                {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                <span>Suchen</span>
              </button>
            </form>

            {searchError && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                <span>{searchError}</span>
                {songQuery.trim() && (
                  <a
                    href={buildYouTubeSearchUrl(songQuery)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold underline"
                  >
                    YouTube öffnen <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            )}

            {searchResults.length > 0 && (
              <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                {searchResults.map((video) => {
                  const alreadyAdded = selected.tracks.some(
                    (t) => t.youtubeVideoId === video.videoId,
                  );
                  return (
                    <div
                      key={video.videoId}
                      className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-2 dark:border-slate-700 dark:bg-slate-800/60"
                    >
                      <img
                        src={video.thumbnailUrl}
                        alt={video.title}
                        loading="lazy"
                        decoding="async"
                        className="h-11 w-16 shrink-0 rounded-lg object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-1 text-xs font-semibold text-slate-900 dark:text-white">
                          {video.title}
                        </p>
                        <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                          {video.channelName}
                          {video.durationLabel ? ` · ${video.durationLabel}` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={alreadyAdded || saving}
                        onClick={() => addSearchVideoAsTrack(video)}
                        className={`shrink-0 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
                          alreadyAdded
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'bg-emerald-600 text-white hover:bg-emerald-700'
                        }`}
                      >
                        {alreadyAdded ? '✓ Drin' : '+ Rein'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Direkt per YouTube-Link einfügen */}
            <form
              onSubmit={addManualTrack}
              className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800"
            >
              <p className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                <Link2 className="h-3.5 w-3.5" /> Oder YouTube-Song-Link direkt einfügen:
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  type="url"
                  value={manualUrl}
                  onChange={(e) => setManualUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={manualTitle}
                    onChange={(e) => setManualTitle(e.target.value)}
                    placeholder="Song-Titel (optional)"
                    className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                  <button
                    type="submit"
                    disabled={saving || !manualUrl.trim()}
                    className="rounded-xl bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700 disabled:opacity-40 dark:bg-slate-200 dark:text-slate-900"
                  >
                    +
                  </button>
                </div>
              </div>
            </form>

            {/* Auto-Ducking & Master-Lautstärke */}
            <div className="space-y-2.5 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
              <label className="flex cursor-pointer items-center justify-between gap-2">
                <span className="font-medium text-slate-700 dark:text-slate-200">
                  Beim Sprach-Zählen Musik automatisch leiser drehen
                </span>
                <input
                  type="checkbox"
                  checked={selected.auto_duck_on_voice}
                  onChange={(e) =>
                    updateSelectedPlaylist({ auto_duck_on_voice: e.target.checked })
                  }
                  className="h-4 w-4 rounded accent-emerald-600"
                />
              </label>

              <div className="space-y-1">
                <div className="flex justify-between text-slate-600 dark:text-slate-300">
                  <span>Standard-Master-Lautstärke</span>
                  <span className="font-mono font-semibold">{selected.master_volume}%</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={100}
                  step={5}
                  value={selected.master_volume}
                  onChange={(e) =>
                    updateSelectedPlaylist({ master_volume: Number(e.target.value) })
                  }
                  className="w-full accent-emerald-600"
                />
              </div>
            </div>
          </div>

          {/* Rechts: Songliste & Pro-Song-Lautstärke-Balance */}
          <div className="space-y-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                Tracks ({selected.tracks.length}) & Lautstärke-Angleichung
              </h4>
              {selected.external_url && (
                <a
                  href={selected.external_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
                >
                  Externe Playlist <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>

            {selected.tracks.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                Suche links nach Songs, um deine Workout-Playlist zu füllen.
              </p>
            ) : (
              <div className="max-h-[420px] space-y-2.5 overflow-y-auto pr-1">
                {selected.tracks.map((track, idx) => (
                  <div
                    key={track.id}
                    className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-700 dark:bg-slate-800/50"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="w-5 text-center text-xs font-bold text-slate-400">
                        {idx + 1}
                      </span>
                      {track.thumbnailUrl && (
                        <img
                          src={track.thumbnailUrl}
                          alt={track.title}
                          loading="lazy"
                          decoding="async"
                          className="h-10 w-14 shrink-0 rounded-lg object-cover"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                          {track.title}
                        </p>
                        <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                          {track.artist}
                          {track.durationLabel ? ` · ${track.durationLabel}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => moveTrack(idx, -1)}
                          disabled={idx === 0}
                          className="rounded-lg p-1 text-slate-500 hover:bg-slate-200 disabled:opacity-30 dark:hover:bg-slate-700"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveTrack(idx, 1)}
                          disabled={idx === selected.tracks.length - 1}
                          className="rounded-lg p-1 text-slate-500 hover:bg-slate-200 disabled:opacity-30 dark:hover:bg-slate-700"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeTrack(track.id)}
                          className="rounded-lg p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Pro-Song Lautstärke-Slider */}
                    <div className="flex items-center gap-2 pl-7 text-[11px] text-slate-500 dark:text-slate-400">
                      <Volume2 className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                      <span>Balance</span>
                      <input
                        type="range"
                        min={20}
                        max={100}
                        step={5}
                        value={track.volumePct}
                        onChange={(e) => updateTrackVolume(track.id, Number(e.target.value))}
                        className="flex-1 accent-amber-500"
                      />
                      <span className="w-8 text-right font-mono font-semibold text-slate-700 dark:text-slate-200">
                        {track.volumePct}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
