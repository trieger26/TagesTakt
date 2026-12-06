export type MotivationThemeId =
  | 'dungeon_ai'
  | 'solo_leveling'
  | 'demon_slayer'
  | 'the_division'
  | 'calm_science';

export type PhotoPose = 'front' | 'side' | 'back' | 'other';

export interface ProgressPhoto {
  id: string;
  user_id: string;
  storage_path: string;
  signedUrl?: string;
  taken_at: string;
  pose: PhotoPose;
  weight_kg: number | null;
  body_fat_pct: number | null;
  notes: string | null;
  created_at?: string;
}

export type MotivationPlatform = 'youtube' | 'instagram' | 'tiktok' | 'website' | 'other';

export type MotivationCategory = 'transformation' | 'workout' | 'nutrition' | 'mindset';

export interface MotivationLink {
  id: string;
  user_id: string;
  title: string;
  creator_name: string;
  platform: MotivationPlatform;
  url: string;
  category: MotivationCategory;
  why_it_motivates: string | null;
  thumbnail_url: string | null;
  resolvedThumbnailUrl?: string | null;
  is_pinned: boolean;
  created_at?: string;
}

export type NewMotivationLink = Omit<
  MotivationLink,
  'id' | 'user_id' | 'created_at' | 'resolvedThumbnailUrl'
>;

export type AchievementTier = 'bronze' | 'silver' | 'gold' | 'platinum';

export interface AchievementItem {
  id: string;
  title: string;
  subtitle: string;
  announcement: string; // Dungeon-AI Flavour-Text
  reward: string; // Augenzwinkernde Belohnung
  tier: AchievementTier;
  unlocked: boolean;
  progressPct: number; // 0..100
  progressLabel: string;
}

export interface CoachMessage {
  id: string;
  tag: string;
  headline: string;
  body: string;
  tone: 'celebrate' | 'reassure' | 'push' | 'humor';
}
