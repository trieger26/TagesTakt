-- =============================================================================
-- TagesTakt – Gesundheitsorganisation: Phase 5 Individuelle Bereichs- & Inhaltsauswahl
-- =============================================================================
-- Ermöglicht es jedem Nutzer im Profil, einzelne Hauptbereiche (Tabs) sowie
-- Unterfunktionen & Kennzahlen per Haken ein- oder auszuschalten.
-- Bestehende Accounts behalten per leerem JSONB-Default alle Funktionen aktiv.

alter table public.health_profiles
add column if not exists feature_settings jsonb not null default '{}'::jsonb;
