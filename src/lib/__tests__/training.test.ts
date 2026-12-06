import { describe, expect, it } from 'vitest';
import {
  BUILTIN_EXERCISES,
  buildExerciseCatalog,
  buildStarterTrainingPlans,
  findAlternativeExercises,
  inferExerciseMetadataFromName,
  searchExerciseCatalog,
} from '../exerciseLibrary';
import {
  buildExerciseProgressSeries,
  calculateWorkoutCaloriesKcal,
  computeExercisePersonalRecords,
  createDraftFromPlan,
  detectNewPersonalRecords,
  estimateOneRepMax,
  extractYouTubeVideoId,
  getLastExercisePerformance,
  getRecentExerciseHistory,
  summarizeWorkoutSetDrafts,
} from '../training';
import {
  doesVideoMatchCreator,
  extractYouTubeRssVideos,
  extractYouTubeSearchVideosFromHtml,
  mergeVideosWithCreatorPriority,
  scoreVideoRelevanceForQuery,
} from '../youtubeSearchCore';
import type { ActiveWorkoutDraft, WorkoutSession, WorkoutSetLog } from '../../types/training';

const sampleSessions: WorkoutSession[] = [
  {
    id: 's1',
    user_id: 'u1',
    plan_id: 'p1',
    plan_title: 'Gym Ganzkörper',
    session_date: '2026-12-01',
    started_at: '2026-12-01T17:00:00Z',
    finished_at: '2026-12-01T17:50:00Z',
    duration_minutes: 50,
    location: 'gym',
    met_value: 5.0,
    calories_burned_kcal: 300,
    total_sets: 3,
    total_reps: 30,
    total_volume_kg: 1800,
    feeling_rating: 4,
    notes: null,
    calendar_event_id: null,
  },
  {
    id: 's2',
    user_id: 'u1',
    plan_id: 'p1',
    plan_title: 'Gym Ganzkörper',
    session_date: '2026-12-04',
    started_at: '2026-12-04T17:00:00Z',
    finished_at: '2026-12-04T17:55:00Z',
    duration_minutes: 55,
    location: 'gym',
    met_value: 5.0,
    calories_burned_kcal: 330,
    total_sets: 3,
    total_reps: 30,
    total_volume_kg: 1950,
    feeling_rating: 5,
    notes: null,
    calendar_event_id: null,
  },
];

const sampleLogs: WorkoutSetLog[] = [
  {
    id: 'l1',
    user_id: 'u1',
    session_id: 's1',
    exercise_key: 'builtin:bench_press_barbell',
    exercise_name: 'Bankdrücken (Langhantel)',
    muscle_group: 'chest',
    set_number: 1,
    weight_kg: 60,
    reps: 10,
    duration_seconds: null,
    distance_km: null,
    is_warmup: false,
    completed: true,
    logged_via: 'touch',
    notes: null,
  },
  {
    id: 'l2',
    user_id: 'u1',
    session_id: 's2',
    exercise_key: 'builtin:bench_press_barbell',
    exercise_name: 'Bankdrücken (Langhantel)',
    muscle_group: 'chest',
    set_number: 1,
    weight_kg: 65,
    reps: 10,
    duration_seconds: null,
    distance_km: null,
    is_warmup: false,
    completed: true,
    logged_via: 'voice_count',
    notes: null,
  },
];

describe('Phase 4 training engine & library', () => {
  it('berechnet Netto-MET-Trainingskalorien identisch zu Phase 2', () => {
    // (5.0 - 1) * 90 kg * 1 h = 360 kcal
    expect(calculateWorkoutCaloriesKcal(60, 5.0, 90)).toBe(360);
    expect(calculateWorkoutCaloriesKcal(30, 5.5, 80)).toBe(180);
  });

  it('berechnet 1RM nach Epley & Satzvolumen korrekt', () => {
    expect(estimateOneRepMax(60, 1)).toBe(60);
    expect(estimateOneRepMax(60, 10)).toBe(80);
    const totals = summarizeWorkoutSetDrafts([
      { completed: true, isWarmup: false, weightKg: 60, reps: 10 },
      { completed: true, isWarmup: true, weightKg: 30, reps: 10 },
      { completed: false, isWarmup: false, weightKg: 60, reps: 10 },
    ]);
    expect(totals.totalSets).toBe(2);
    expect(totals.totalReps).toBe(20);
    expect(totals.totalVolumeKg).toBe(600); // Aufwärmsatz & unerledigter Satz zählen nicht ins Arbeitsvolumen
  });

  it('findet die letzte Leistung (Progressive Overload), PRs und Fortschrittskurve', () => {
    const last = getLastExercisePerformance('builtin:bench_press_barbell', sampleSessions, sampleLogs);
    expect(last?.sessionDate).toBe('2026-12-04');
    expect(last?.summaryLabel).toContain('10×65 kg');

    const prs = computeExercisePersonalRecords(sampleSessions, sampleLogs);
    expect(prs).toHaveLength(1);
    expect(prs[0].bestWeightKg).toBe(65);
    expect(prs[0].bestEstimated1RmKg).toBeCloseTo(86.7, 1);

    const series = buildExerciseProgressSeries(
      'builtin:bench_press_barbell',
      sampleSessions,
      sampleLogs,
    );
    expect(series).toHaveLength(2);
    expect(series[0].maxWeightKg).toBe(60);
    expect(series[1].maxWeightKg).toBe(65);

    const newDraft: ActiveWorkoutDraft = {
      planId: 'p1',
      planTitle: 'Gym Push',
      location: 'gym',
      availableEquipment: ['barbell'],
      metValue: 5.0,
      playlistId: null,
      externalMusicUrl: null,
      startedAtIso: '2026-12-06T17:00:00Z',
      exercises: [
        {
          id: 'ex1',
          exerciseKey: 'builtin:bench_press_barbell',
          exerciseName: 'Bankdrücken (Langhantel)',
          muscleGroup: 'chest',
          equipment: 'barbell',
          trackingType: 'weight_reps',
          targetRepsMin: 8,
          targetRepsMax: 12,
          targetDurationSeconds: null,
          restSeconds: 90,
          notes: '',
          sets: [
            {
              id: 'set1',
              setNumber: 1,
              weightKg: 70,
              reps: 8,
              durationSeconds: null,
              distanceKm: null,
              isWarmup: false,
              completed: true,
              loggedVia: 'voice_count',
              notes: '',
            },
          ],
        },
      ],
    };
    const newHits = detectNewPersonalRecords(newDraft, prs);
    expect(newHits).toHaveLength(1);
    expect(newHits[0].detail).toContain('70 kg');
  });

  it('findet passende Ersatzübungen für Home-Equipment und liefert Starter-Pläne', () => {
    const catalog = buildExerciseCatalog([]);
    expect(catalog.length).toBe(BUILTIN_EXERCISES.length);
    const homeChestAlts = findAlternativeExercises(
      'builtin:chest_press_machine',
      'chest',
      catalog,
      'home',
      ['bodyweight'],
    );
    expect(homeChestAlts.some((e) => e.key === 'builtin:pushups')).toBe(true);
    expect(buildStarterTrainingPlans()).toHaveLength(3);
  });

  it('findet komplexe deutsche Gym-Suchanfragen wie Klimmzug im Hammergriff mit Unterstützung an einer Maschine', () => {
    const catalog = buildExerciseCatalog([]);
    const hits = searchExerciseCatalog(
      catalog,
      'Klimmzug im Hammergriff mit Unterstützung an einer Maschine',
    );
    expect(hits.length).toBeGreaterThan(0);
    expect(hits[0].key).toBe('builtin:assisted_pullup_hammer');

    const singularHits = searchExerciseCatalog(catalog, 'Klimmzüge');
    expect(singularHits.some((e) => e.key === 'builtin:pullups_free')).toBe(true);

    const inferred = inferExerciseMetadataFromName('Klimmzug im Hammergriff mit Unterstützung Maschine');
    expect(inferred.muscle_group).toBe('back');
    expect(inferred.equipment).toBe('machine');
  });

  it('übernimmt Plan-Startgewichte ins Live-Workout und vergleicht vorherige Trainingstage', () => {
    const history = getRecentExerciseHistory(
      'builtin:bench_press_barbell',
      sampleSessions,
      sampleLogs,
      5,
    );
    expect(history).toHaveLength(2);
    expect(history[0].sessionDate).toBe('2026-12-04');
    expect(history[0].maxWeightKg).toBe(65);
    expect(history[1].maxWeightKg).toBe(60);

    const draftWithPlanWeight = createDraftFromPlan(
      {
        id: 'p-test',
        user_id: 'u1',
        title: 'Test-Plan',
        description: null,
        location: 'gym',
        available_equipment: ['machine'],
        focus_tag: 'Ganzkörper',
        scheduled_weekdays: [],
        estimated_duration_minutes: 45,
        default_met: 5.0,
        playlist_id: null,
        external_music_url: null,
        is_archived: false,
        sort_order: 0,
        exercises: [
          {
            id: 'pe1',
            user_id: 'u1',
            plan_id: 'p-test',
            exercise_key: 'builtin:assisted_pullup_hammer',
            exercise_name: 'Klimmzug im Hammergriff mit Unterstützung (Maschine)',
            muscle_group: 'back',
            equipment: 'machine',
            tracking_type: 'weight_reps',
            sort_order: 0,
            target_sets: 3,
            target_weight_kg: 35,
            target_reps_min: 8,
            target_reps_max: 12,
            target_duration_seconds: null,
            rest_seconds: 90,
            notes: null,
          },
        ],
      },
      [],
      [],
    );

    expect(draftWithPlanWeight.exercises[0].sets[0].weightKg).toBe(35);
  });

  it('extrahiert YouTube-Video-IDs, RSS-Einträge und Suchtreffer sauber', () => {
    expect(extractYouTubeVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(extractYouTubeVideoId('https://youtu.be/dQw4w9WgXcQ?t=30')).toBe('dQw4w9WgXcQ');
    expect(extractYouTubeVideoId('https://www.youtube.com/shorts/abcDEF12345')).toBe('abcDEF12345');

    const sampleXml = `<feed><entry><yt:videoId>vid12345678</yt:videoId><title>Bankdrücken richtig ausführen</title><author><name>Coach Demo</name></author></entry></feed>`;
    const rssVideos = extractYouTubeRssVideos(sampleXml);
    expect(rssVideos).toHaveLength(1);
    expect(scoreVideoRelevanceForQuery(rssVideos[0], 'Bankdrücken')).toBeGreaterThan(0.5);

    const sampleHtml = `<script>var ytInitialData = {"contents":{"videoRenderer":{"videoId":"xyz12345678","title":{"runs":[{"text":"Latzug Ausführung Tipps"}]},"ownerText":{"runs":[{"text":"Gym Channel"}]},"lengthText":{"simpleText":"4:12"}}}};</script>`;
    const parsedSearch = extractYouTubeSearchVideosFromHtml(sampleHtml);
    expect(parsedSearch).toHaveLength(1);
    expect(parsedSearch[0].videoId).toBe('xyz12345678');
    expect(parsedSearch[0].durationLabel).toBe('4:12');
  });

  it('gibt gespeicherten Vorbildern Vorrang – aber nur wenn echte Kanal- & Übungstreffer existieren', () => {
    const genuineCreatorVideo = {
      videoId: 'creator0001',
      title: 'Klimmzug richtig ausführen – Tipps',
      channelName: 'Coach Stef',
      durationLabel: '5:10',
      thumbnailUrl: 'https://i.ytimg.com/vi/creator0001/hqdefault.jpg',
      url: 'https://www.youtube.com/watch?v=creator0001',
      source: 'youtube_search' as const,
    };
    const foreignChannelNoise = {
      videoId: 'foreign0002',
      title: 'Klimmzug Tutorial',
      channelName: 'Irgendein Fremder Kanal',
      durationLabel: '3:00',
      thumbnailUrl: 'https://i.ytimg.com/vi/foreign0002/hqdefault.jpg',
      url: 'https://www.youtube.com/watch?v=foreign0002',
      source: 'youtube_search' as const,
    };
    const generalVideo = {
      videoId: 'general0003',
      title: 'Klimmzug Technik für Anfänger',
      channelName: 'Fitness Kanal',
      durationLabel: '4:00',
      thumbnailUrl: 'https://i.ytimg.com/vi/general0003/hqdefault.jpg',
      url: 'https://www.youtube.com/watch?v=general0003',
      source: 'youtube_search' as const,
    };

    expect(doesVideoMatchCreator(genuineCreatorVideo, 'Coach Stef')).toBe(true);
    expect(doesVideoMatchCreator(foreignChannelNoise, 'Coach Stef')).toBe(false);

    // Fall 1: Echtes Vorbild-Video existiert -> landet auf Platz 1 mit isPreferredCreator = true
    const withHit = mergeVideosWithCreatorPriority(
      [{ creatorName: 'Coach Stef', videos: [foreignChannelNoise, genuineCreatorVideo] }],
      [generalVideo],
      'Klimmzug',
      6,
    );
    expect(withHit.preferredHitCount).toBe(1);
    expect(withHit.videos[0].videoId).toBe('creator0001');
    expect(withHit.videos[0].isPreferredCreator).toBe(true);
    expect(withHit.videos[1].videoId).toBe('general0003');
    expect(withHit.videos[1].isPreferredCreator).toBe(false);

    // Fall 2: Vorbild hat die Übung NICHT -> fremder Kanal wird NICHT als Vorbild markiert, sauberer Fallback
    const withoutHit = mergeVideosWithCreatorPriority(
      [{ creatorName: 'Coach Stef', videos: [foreignChannelNoise] }],
      [generalVideo],
      'Klimmzug',
      6,
    );
    expect(withoutHit.preferredHitCount).toBe(0);
    expect(withoutHit.videos[0].videoId).toBe('general0003');
    expect(withoutHit.videos[0].isPreferredCreator).toBe(false);
  });
});
