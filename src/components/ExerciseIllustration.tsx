import { MUSCLE_GROUP_META } from '../lib/exerciseLibrary';
import type { ExerciseIllustrationKey, MuscleGroup } from '../types/training';

interface ExerciseIllustrationProps {
  illustrationKey: ExerciseIllustrationKey;
  muscleGroup: MuscleGroup;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'h-12 w-12',
  md: 'h-16 w-16',
  lg: 'h-24 w-24',
};

/**
 * Kompakte, lokal gerenderte Übungs- & Muskel-Illustration (SVG, 0 €, offline-fähig).
 * Hebt Zielmuskulatur und Bewegungsrichtung klar hervor.
 */
export function ExerciseIllustration({
  illustrationKey,
  muscleGroup,
  size = 'md',
  className = '',
}: ExerciseIllustrationProps) {
  const accent = MUSCLE_GROUP_META[muscleGroup]?.accentHex ?? '#0d9488';

  return (
    <div
      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200/80 bg-gradient-to-br from-slate-50 to-slate-100 dark:border-slate-700/80 dark:from-slate-800 dark:to-slate-900 ${SIZE_CLASSES[size]} ${className}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 80 80" className="h-full w-full p-1.5" fill="none">
        {/* Subtiler Hintergrund-Kreis */}
        <circle cx="40" cy="40" r="32" fill={accent} fillOpacity="0.1" />

        {illustrationKey === 'chest_press' && (
          <>
            {/* Bank */}
            <rect x="14" y="54" width="52" height="5" rx="2.5" className="fill-slate-400 dark:fill-slate-500" />
            {/* Körper liegend */}
            <circle cx="22" cy="48" r="5" className="fill-slate-600 dark:fill-slate-300" />
            <rect x="27" y="45" width="24" height="7" rx="3.5" fill={accent} />
            {/* Arme drücken nach oben */}
            <path d="M35 45 L35 24 M45 45 L45 24" stroke="currentColor" strokeWidth="4" strokeLinecap="round" className="text-slate-700 dark:text-slate-200" />
            {/* Hantel / Stange */}
            <line x1="22" y1="22" x2="58" y2="22" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" className="text-slate-800 dark:text-white" />
            <rect x="19" y="16" width="5" height="12" rx="2" fill={accent} />
            <rect x="56" y="16" width="5" height="12" rx="2" fill={accent} />
            {/* Pfeil nach oben */}
            <path d="M40 16 L40 9 M37 12 L40 9 L43 12" stroke={accent} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </>
        )}

        {illustrationKey === 'chest_fly' && (
          <>
            <circle cx="40" cy="20" r="5.5" className="fill-slate-600 dark:fill-slate-300" />
            <rect x="33" y="28" width="14" height="20" rx="5" fill={accent} />
            {/* Arme im Bogen zusammen */}
            <path d="M33 33 Q16 33 18 46" stroke="currentColor" strokeWidth="4" strokeLinecap="round" className="text-slate-700 dark:text-slate-200" />
            <path d="M47 33 Q64 33 62 46" stroke="currentColor" strokeWidth="4" strokeLinecap="round" className="text-slate-700 dark:text-slate-200" />
            {/* Pfeile nach innen */}
            <path d="M22 52 Q31 58 37 52" stroke={accent} strokeWidth="2.5" strokeLinecap="round" />
            <path d="M58 52 Q49 58 43 52" stroke={accent} strokeWidth="2.5" strokeLinecap="round" />
          </>
        )}

        {illustrationKey === 'back_pull' && (
          <>
            {/* Latzug-Stange oben */}
            <line x1="16" y1="16" x2="64" y2="16" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" className="text-slate-800 dark:text-white" />
            <line x1="40" y1="6" x2="40" y2="16" stroke={accent} strokeWidth="2.5" />
            {/* Kopf & Rücken (V-Form) */}
            <circle cx="40" cy="30" r="5" className="fill-slate-600 dark:fill-slate-300" />
            <path d="M31 37 L49 37 L45 58 L35 58 Z" fill={accent} />
            {/* Arme nach oben greifend */}
            <path d="M31 38 L22 18 M49 38 L58 18" stroke="currentColor" strokeWidth="4" strokeLinecap="round" className="text-slate-700 dark:text-slate-200" />
            {/* Zugrichtung nach unten */}
            <path d="M16 24 L16 36 M13 33 L16 36 L19 33" stroke={accent} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </>
        )}

        {illustrationKey === 'back_row' && (
          <>
            {/* Sitzend / vorgebeugt */}
            <circle cx="52" cy="24" r="5" className="fill-slate-600 dark:fill-slate-300" />
            <path d="M49 30 L39 50 L49 52 L56 34 Z" fill={accent} />
            {/* Beine */}
            <path d="M40 51 L24 57 L24 66" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" className="text-slate-600 dark:text-slate-300" />
            {/* Zugseil & Arm */}
            <line x1="14" y1="42" x2="36" y2="42" stroke={accent} strokeWidth="2.5" strokeDasharray="3 2" />
            <path d="M51 35 L36 42" stroke="currentColor" strokeWidth="4" strokeLinecap="round" className="text-slate-800 dark:text-white" />
            {/* Zugrichtung nach hinten */}
            <path d="M22 32 L34 32 M31 29 L34 32 L31 35" stroke={accent} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </>
        )}

        {illustrationKey === 'legs_squat' && (
          <>
            {/* Kopf & Oberkörper */}
            <circle cx="42" cy="18" r="5" className="fill-slate-600 dark:fill-slate-300" />
            <line x1="41" y1="24" x2="36" y2="42" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" className="text-slate-700 dark:text-slate-200" />
            {/* Hantelstange */}
            <line x1="25" y1="25" x2="55" y2="25" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="text-slate-800 dark:text-white" />
            {/* Beine gebeugt (hervorgehoben) */}
            <path d="M36 42 L51 48 L43 65" stroke={accent} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
            {/* Boden */}
            <line x1="20" y1="67" x2="60" y2="67" className="stroke-slate-400 dark:stroke-slate-600" strokeWidth="2.5" strokeLinecap="round" />
            {/* Pfeil auf/ab */}
            <path d="M22 36 L22 50 M19 47 L22 50 L25 47" stroke={accent} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
          </>
        )}

        {illustrationKey === 'legs_hinge' && (
          <>
            {/* RDL vorgebeugt */}
            <circle cx="56" cy="27" r="5" className="fill-slate-600 dark:fill-slate-300" />
            <line x1="51" y1="30" x2="31" y2="39" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" className="text-slate-700 dark:text-slate-200" />
            {/* Beinrückseite hervorgehoben */}
            <path d="M31 39 L34 65" stroke={accent} strokeWidth="5.5" strokeLinecap="round" />
            {/* Arm & Hantel */}
            <line x1="46" y1="33" x2="46" y2="55" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" className="text-slate-800 dark:text-white" />
            <circle cx="46" cy="58" r="4.5" fill={accent} />
            <line x1="18" y1="67" x2="62" y2="67" className="stroke-slate-400 dark:stroke-slate-600" strokeWidth="2.5" strokeLinecap="round" />
          </>
        )}

        {illustrationKey === 'legs_extension' && (
          <>
            {/* Sitz */}
            <path d="M22 26 L22 48 L44 48" className="stroke-slate-400 dark:stroke-slate-500" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="29" cy="22" r="5" className="fill-slate-600 dark:fill-slate-300" />
            <line x1="29" y1="28" x2="29" y2="44" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" className="text-slate-700 dark:text-slate-200" />
            {/* Bein streckt nach vorne */}
            <path d="M29 44 L46 44 L61 36" stroke={accent} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M56 54 Q63 48 63 40" stroke={accent} strokeWidth="2.2" strokeLinecap="round" strokeDasharray="3 2" />
          </>
        )}

        {illustrationKey === 'shoulders_press' && (
          <>
            <circle cx="40" cy="30" r="5" className="fill-slate-600 dark:fill-slate-300" />
            <rect x="33" y="37" width="14" height="22" rx="4" className="fill-slate-500 dark:fill-slate-400" />
            {/* Schultern betont */}
            <circle cx="31" cy="39" r="4.5" fill={accent} />
            <circle cx="49" cy="39" r="4.5" fill={accent} />
            {/* Arme nach oben */}
            <path d="M31 38 L25 18 M49 38 L55 18" stroke="currentColor" strokeWidth="4" strokeLinecap="round" className="text-slate-800 dark:text-white" />
            <rect x="18" y="14" width="12" height="5" rx="2" fill={accent} />
            <rect x="50" y="14" width="12" height="5" rx="2" fill={accent} />
          </>
        )}

        {illustrationKey === 'shoulders_raise' && (
          <>
            <circle cx="40" cy="22" r="5" className="fill-slate-600 dark:fill-slate-300" />
            <rect x="34" y="29" width="12" height="26" rx="4" className="fill-slate-500 dark:fill-slate-400" />
            <circle cx="32" cy="32" r="4.5" fill={accent} />
            <circle cx="48" cy="32" r="4.5" fill={accent} />
            {/* Seitlich gehobene Arme */}
            <path d="M32 32 L14 35 M48 32 L66 35" stroke="currentColor" strokeWidth="4" strokeLinecap="round" className="text-slate-800 dark:text-white" />
            <circle cx="13" cy="35" r="3.5" fill={accent} />
            <circle cx="67" cy="35" r="3.5" fill={accent} />
            <path d="M16 48 Q12 43 13 39 M64 48 Q68 43 67 39" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
          </>
        )}

        {illustrationKey === 'arms_curl' && (
          <>
            <circle cx="36" cy="20" r="5" className="fill-slate-600 dark:fill-slate-300" />
            <line x1="36" y1="26" x2="36" y2="56" stroke="currentColor" strokeWidth="5" strokeLinecap="round" className="text-slate-600 dark:text-slate-300" />
            {/* Gebeugter Bizeps-Arm */}
            <path d="M36 31 L40 46 L55 34" stroke={accent} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="57" cy="32" r="4.5" className="fill-slate-800 dark:fill-white" />
            <path d="M54 48 Q59 43 58 38" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
          </>
        )}

        {illustrationKey === 'arms_triceps' && (
          <>
            <line x1="56" y1="8" x2="56" y2="28" stroke={accent} strokeWidth="2.5" strokeDasharray="3 2" />
            <circle cx="34" cy="20" r="5" className="fill-slate-600 dark:fill-slate-300" />
            <line x1="34" y1="26" x2="34" y2="58" stroke="currentColor" strokeWidth="5" strokeLinecap="round" className="text-slate-600 dark:text-slate-300" />
            {/* Arm drückt nach unten */}
            <path d="M34 31 L42 41 L54 53" stroke={accent} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M61 36 L61 52 M58 49 L61 52 L64 49" stroke={accent} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
          </>
        )}

        {illustrationKey === 'core_plank' && (
          <>
            {/* Körper gerade in Plank-Linie */}
            <circle cx="20" cy="40" r="5" className="fill-slate-600 dark:fill-slate-300" />
            <line x1="25" y1="42" x2="62" y2="50" stroke={accent} strokeWidth="5.5" strokeLinecap="round" />
            {/* Unterarmstütz */}
            <path d="M28 43 L26 57 L19 57" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" className="text-slate-700 dark:text-slate-200" />
            <line x1="62" y1="50" x2="64" y2="57" stroke="currentColor" strokeWidth="4" strokeLinecap="round" className="text-slate-700 dark:text-slate-200" />
            <line x1="14" y1="60" x2="68" y2="60" className="stroke-slate-400 dark:stroke-slate-600" strokeWidth="2.5" strokeLinecap="round" />
          </>
        )}

        {illustrationKey === 'core_crunch' && (
          <>
            <circle cx="28" cy="30" r="5" className="fill-slate-600 dark:fill-slate-300" />
            <path d="M31 35 Q39 48 49 48" stroke={accent} strokeWidth="5.5" strokeLinecap="round" />
            <path d="M49 48 L57 38 L64 56" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" className="text-slate-700 dark:text-slate-200" />
            <line x1="16" y1="59" x2="66" y2="59" className="stroke-slate-400 dark:stroke-slate-600" strokeWidth="2.5" strokeLinecap="round" />
          </>
        )}

        {illustrationKey === 'cardio_run' && (
          <>
            <circle cx="46" cy="18" r="5" className="fill-slate-600 dark:fill-slate-300" />
            <line x1="44" y1="24" x2="38" y2="41" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" className="text-slate-700 dark:text-slate-200" />
            <path d="M38 41 L52 47 L56 60 M38 41 L26 50 L20 46" stroke={accent} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M42 28 L55 31 M42 28 L30 33" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" className="text-slate-700 dark:text-slate-200" />
            <line x1="16" y1="64" x2="64" y2="64" stroke={accent} strokeWidth="2.5" strokeDasharray="4 3" strokeLinecap="round" />
          </>
        )}

        {illustrationKey === 'cardio_bike' && (
          <>
            <circle cx="25" cy="54" r="10" stroke="currentColor" strokeWidth="3" className="text-slate-600 dark:text-slate-300" />
            <circle cx="55" cy="54" r="10" stroke="currentColor" strokeWidth="3" className="text-slate-600 dark:text-slate-300" />
            <path d="M25 54 L39 38 L53 38 L55 54 M39 38 L42 54" stroke={accent} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="46" cy="22" r="4.5" fill={accent} />
          </>
        )}

        {(illustrationKey === 'mobility_stretch' || illustrationKey === 'full_body') && (
          <>
            <circle cx="40" cy="18" r="5" className="fill-slate-600 dark:fill-slate-300" />
            <line x1="40" y1="24" x2="40" y2="46" stroke={accent} strokeWidth="5" strokeLinecap="round" />
            <path d="M22 30 Q40 24 58 30" stroke="currentColor" strokeWidth="3.8" strokeLinecap="round" className="text-slate-700 dark:text-slate-200" />
            <path d="M40 46 L28 63 M40 46 L52 63" stroke="currentColor" strokeWidth="4" strokeLinecap="round" className="text-slate-700 dark:text-slate-200" />
          </>
        )}
      </svg>
    </div>
  );
}
