-- =============================================================================
-- TagesTakt – Gesundheitsorganisation: Phase 1.7 Motivations-Welten (Themes)
-- =============================================================================

alter table public.health_profiles
add column if not exists motivation_theme text not null default 'dungeon_ai'
check (
  motivation_theme in (
    'dungeon_ai',
    'solo_leveling',
    'demon_slayer',
    'the_division',
    'calm_science'
  )
);
