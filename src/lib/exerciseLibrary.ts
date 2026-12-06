import type {
  BuiltinExerciseDefinition,
  EquipmentType,
  ExerciseCatalogItem,
  MuscleGroup,
  NewTrainingPlan,
  TrainingExerciseRecord,
  TrainingLocation,
} from '../types/training';

export const MUSCLE_GROUP_META: Record<
  MuscleGroup,
  { label: string; shortLabel: string; badgeClass: string; accentHex: string }
> = {
  chest: {
    label: 'Brust',
    shortLabel: 'Brust',
    badgeClass: 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300',
    accentHex: '#e11d48',
  },
  back: {
    label: 'Rücken',
    shortLabel: 'Rücken',
    badgeClass: 'bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300',
    accentHex: '#0284c7',
  },
  legs: {
    label: 'Beine & Gesäß',
    shortLabel: 'Beine',
    badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300',
    accentHex: '#059669',
  },
  shoulders: {
    label: 'Schultern',
    shortLabel: 'Schultern',
    badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300',
    accentHex: '#d97706',
  },
  arms: {
    label: 'Arme (Bizeps & Trizeps)',
    shortLabel: 'Arme',
    badgeClass: 'bg-violet-100 text-violet-800 dark:bg-violet-950/70 dark:text-violet-300',
    accentHex: '#7c3aed',
  },
  core: {
    label: 'Bauch & Core',
    shortLabel: 'Core',
    badgeClass: 'bg-teal-100 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300',
    accentHex: '#0d9488',
  },
  cardio: {
    label: 'Ausdauer / Cardio',
    shortLabel: 'Cardio',
    badgeClass: 'bg-orange-100 text-orange-800 dark:bg-orange-950/70 dark:text-orange-300',
    accentHex: '#ea580c',
  },
  full_body: {
    label: 'Ganzkörper',
    shortLabel: 'Ganzkörper',
    badgeClass: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300',
    accentHex: '#4f46e5',
  },
  mobility: {
    label: 'Mobilität & Dehnen',
    shortLabel: 'Mobility',
    badgeClass: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-950/70 dark:text-cyan-300',
    accentHex: '#0891b2',
  },
};

export const MUSCLE_GROUP_ORDER: MuscleGroup[] = [
  'chest',
  'back',
  'legs',
  'shoulders',
  'arms',
  'core',
  'cardio',
  'full_body',
  'mobility',
];

export const EQUIPMENT_META: Record<
  EquipmentType,
  { label: string; shortLabel: string; defaultLocation: TrainingLocation }
> = {
  machine: { label: 'Gerät / Maschine', shortLabel: 'Gerät', defaultLocation: 'gym' },
  barbell: { label: 'Langhantel', shortLabel: 'Langhantel', defaultLocation: 'gym' },
  dumbbell: { label: 'Kurzhanteln', shortLabel: 'Kurzhantel', defaultLocation: 'both' },
  cable: { label: 'Kabelzug', shortLabel: 'Kabelzug', defaultLocation: 'gym' },
  bodyweight: { label: 'Körpergewicht', shortLabel: 'Bodyweight', defaultLocation: 'both' },
  bands: { label: 'Widerstandsbänder', shortLabel: 'Bänder', defaultLocation: 'home' },
  kettlebell: { label: 'Kettlebell', shortLabel: 'Kettlebell', defaultLocation: 'both' },
  cardio_machine: { label: 'Cardio-Gerät', shortLabel: 'Cardio-Gerät', defaultLocation: 'gym' },
  other: { label: 'Sonstiges', shortLabel: 'Sonstiges', defaultLocation: 'both' },
};

export const EQUIPMENT_ORDER: EquipmentType[] = [
  'machine',
  'barbell',
  'dumbbell',
  'cable',
  'bodyweight',
  'bands',
  'kettlebell',
  'cardio_machine',
  'other',
];

export const LOCATION_META: Record<
  TrainingLocation,
  { label: string; shortLabel: string; description: string; defaultEquipment: EquipmentType[] }
> = {
  gym: {
    label: 'Fitnessstudio (Gym)',
    shortLabel: 'Gym',
    description: 'Geräte, Kabelzug, Lang- & Kurzhanteln',
    defaultEquipment: ['machine', 'barbell', 'dumbbell', 'cable', 'bodyweight', 'cardio_machine'],
  },
  home: {
    label: 'Zuhause (Home-Workout)',
    shortLabel: 'Zuhause',
    description: 'Körpergewicht, optional Kurzhanteln oder Bänder',
    defaultEquipment: ['bodyweight', 'dumbbell', 'bands'],
  },
  both: {
    label: 'Flexibel (Gym & Zuhause)',
    shortLabel: 'Flexibel',
    description: 'Alle Übungen & Ausrüstungen kombinierbar',
    defaultEquipment: ['machine', 'barbell', 'dumbbell', 'cable', 'bodyweight', 'bands', 'cardio_machine'],
  },
};

export const BUILTIN_EXERCISES: BuiltinExerciseDefinition[] = [
  // --- BRUST ---
  {
    key: 'builtin:chest_press_machine',
    builtinId: 'chest_press_machine',
    name: 'Brustpresse (Gerät)',
    muscle_group: 'chest',
    secondary_muscles: ['shoulders', 'arms'],
    equipment: 'machine',
    location: 'gym',
    tracking_type: 'weight_reps',
    default_met: 5.0,
    illustration_key: 'chest_press',
    cues: [
      'Sitz so einstellen, dass die Griffe auf mittlerer Brusthöhe liegen.',
      'Schulterblätter bewusst nach hinten-unten ins Polster drücken.',
      'Kontrolliert nach vorne drücken, Ellenbogen nicht komplett durchstrecken.',
      'Langsam (2–3 Sek.) zurückführen bis zur angenehmen Dehnung.',
    ],
    common_mistakes: [
      'Schultern nach vorne einrollen statt Brust stolz oben zu halten.',
      'Gewicht am Ende schwungvoll zurückfallen lassen.',
    ],
    keywords: ['brustpresse', 'chest press', 'brust', 'maschine', 'drücken'],
    default_rest_seconds: 90,
    default_reps_min: 8,
    default_reps_max: 12,
    default_duration_seconds: null,
  },
  {
    key: 'builtin:bench_press_barbell',
    builtinId: 'bench_press_barbell',
    name: 'Bankdrücken (Langhantel)',
    muscle_group: 'chest',
    secondary_muscles: ['shoulders', 'arms'],
    equipment: 'barbell',
    location: 'gym',
    tracking_type: 'weight_reps',
    default_met: 5.5,
    illustration_key: 'chest_press',
    cues: [
      'Füße stabil auf dem Boden, leichtes natürliches Hohlkreuz, Schulterblätter zusammen.',
      'Etwas breiter als schulterbreit greifen, Handgelenke gerade halten.',
      'Stange kontrolliert bis zur unteren Brust senken (Ellenbogen ca. 45°).',
      'Explosiv und sauber wieder nach oben drücken.',
    ],
    common_mistakes: [
      'Ellenbogen im 90°-Winkel nach außen abspreizen (belastet die Schulter).',
      'Stange von der Brust abfedern lassen.',
    ],
    keywords: ['bankdrücken', 'bench press', 'langhantel', 'brust'],
    default_rest_seconds: 120,
    default_reps_min: 6,
    default_reps_max: 10,
    default_duration_seconds: null,
  },
  {
    key: 'builtin:incline_db_press',
    builtinId: 'incline_db_press',
    name: 'Schrägbankdrücken (Kurzhanteln)',
    muscle_group: 'chest',
    secondary_muscles: ['shoulders', 'arms'],
    equipment: 'dumbbell',
    location: 'both',
    tracking_type: 'weight_reps',
    default_met: 5.0,
    illustration_key: 'chest_press',
    cues: [
      'Bank auf ca. 30° einstellen (nicht zu steil, sonst dominiert die Schulter).',
      'Kurzhanteln leicht eingedreht (ca. 30–45°) kontrolliert seitlich absenken.',
      'Aus der oberen Brust stabil nach oben führen, Hanteln oben nicht aneinanderknallen.',
    ],
    common_mistakes: [
      'Bank auf 45–60° gestellt → wird eher zur Schulterübung.',
      'Unterarme knicken nach innen oder außen ab.',
    ],
    keywords: ['schrägbank', 'incline', 'kurzhantel', 'obere brust'],
    default_rest_seconds: 90,
    default_reps_min: 8,
    default_reps_max: 12,
    default_duration_seconds: null,
  },
  {
    key: 'builtin:cable_fly',
    builtinId: 'cable_fly',
    name: 'Butterfly / Kabelzug-Flys',
    muscle_group: 'chest',
    secondary_muscles: ['shoulders'],
    equipment: 'cable',
    location: 'gym',
    tracking_type: 'weight_reps',
    default_met: 4.5,
    illustration_key: 'chest_fly',
    cues: [
      'Leicht nach vorne gelehnt stehen, Ellenbogen minimal gebeugt und fixiert.',
      'Arme in einem weiten Bogen vor der Brust zusammenführen (wie einen Baum umarmen).',
      'Am Ende kurz 1 Sekunde die Brust anspannen, dann langsam öffnen.',
    ],
    common_mistakes: [
      'Aus einer Drückbewegung statt einer sauberen Umarmungsbewegung arbeiten.',
      'Zu viel Gewicht und dadurch Schwung aus dem Oberkörper.',
    ],
    keywords: ['butterfly', 'flys', 'fliegende', 'kabelzug', 'pec deck'],
    default_rest_seconds: 60,
    default_reps_min: 10,
    default_reps_max: 15,
    default_duration_seconds: null,
  },
  {
    key: 'builtin:pushups',
    builtinId: 'pushups',
    name: 'Liegestütze',
    muscle_group: 'chest',
    secondary_muscles: ['arms', 'shoulders', 'core'],
    equipment: 'bodyweight',
    location: 'both',
    tracking_type: 'bodyweight_reps',
    default_met: 5.5,
    illustration_key: 'chest_press',
    cues: [
      'Körper bildet eine gerade Linie – Bauch und Gesäß fest anspannen.',
      'Hände etwas breiter als schulterbreit, Ellenbogen ca. 45° nach hinten-außen.',
      'Brust kontrolliert Richtung Boden senken und kraftvoll hochdrücken.',
    ],
    common_mistakes: [
      'Hüfte hängt durch oder Po steht zu hoch.',
      'Nur halbe Wiederholungen ohne volle Tiefe.',
    ],
    keywords: ['liegestütze', 'pushups', 'push up', 'home', 'bodyweight'],
    default_rest_seconds: 60,
    default_reps_min: 8,
    default_reps_max: 15,
    default_duration_seconds: null,
  },

  // --- RÜCKEN ---
  {
    key: 'builtin:lat_pulldown',
    builtinId: 'lat_pulldown',
    name: 'Latzug (weit / mittel)',
    muscle_group: 'back',
    secondary_muscles: ['arms'],
    equipment: 'cable',
    location: 'gym',
    tracking_type: 'weight_reps',
    default_met: 5.0,
    illustration_key: 'back_pull',
    cues: [
      'Oberschenkel fest unter das Polster klemmen, Brust leicht anheben.',
      'Bewegung startet durch Herunterziehen der Schulterblätter.',
      'Stange kontrolliert Richtung obere Brust ziehen – Ellenbogen nach unten denken.',
      'Arme oben sauber in die Dehnung strecken.',
    ],
    common_mistakes: [
      'Oberkörper weit nach hinten schwingen, um Gewicht zu bewegen.',
      'Stange in den Nacken ziehen (unnötiger Schulterstress).',
    ],
    keywords: ['latzug', 'lat pulldown', 'rücken', 'breite', 'lat'],
    default_rest_seconds: 90,
    default_reps_min: 8,
    default_reps_max: 12,
    default_duration_seconds: null,
  },
  {
    key: 'builtin:seated_cable_row',
    builtinId: 'seated_cable_row',
    name: 'Rudern am Kabelzug / Maschine',
    muscle_group: 'back',
    secondary_muscles: ['arms', 'shoulders'],
    equipment: 'cable',
    location: 'gym',
    tracking_type: 'weight_reps',
    default_met: 5.0,
    illustration_key: 'back_row',
    cues: [
      'Aufrecht sitzen, Brust stolz, unterer Rücken stabil neutral.',
      'Griff Richtung Bauchnabel ziehen, Ellenbogen eng am Körper vorbeiführen.',
      'Schulterblätter hinten kurz zusammenführen, dann kontrolliert strecken.',
    ],
    common_mistakes: [
      'Mit dem Oberkörper stark vor- und zurückwippen.',
      'Schultern zu den Ohren hochziehen.',
    ],
    keywords: ['rudern', 'cable row', 'seated row', 'rückenmaschine', 'rücken'],
    default_rest_seconds: 90,
    default_reps_min: 8,
    default_reps_max: 12,
    default_duration_seconds: null,
  },
  {
    key: 'builtin:dumbbell_row',
    builtinId: 'dumbbell_row',
    name: 'Einarmiges Kurzhantel-Rudern',
    muscle_group: 'back',
    secondary_muscles: ['arms', 'core'],
    equipment: 'dumbbell',
    location: 'both',
    tracking_type: 'weight_reps',
    default_met: 5.0,
    illustration_key: 'back_row',
    cues: [
      'Mit einer Hand & Knie stabil auf einer Bank (oder Stuhl) abstützen, Rücken gerade.',
      'Hantel in einem leichten Bogen Richtung Hüfte ziehen – nicht gerade hoch zur Schulter.',
      'Oben kurz halten und kontrolliert in die volle Dehnung ablassen.',
    ],
    common_mistakes: [
      'Oberkörper bei jeder Wiederholung stark aufdrehen.',
      'Zu stark aus dem Bizeps statt aus dem Rücken ziehen.',
    ],
    keywords: ['kurzhantel rudern', 'dumbbell row', 'einarmig', 'rücken'],
    default_rest_seconds: 75,
    default_reps_min: 8,
    default_reps_max: 12,
    default_duration_seconds: null,
  },
  {
    key: 'builtin:band_row',
    builtinId: 'band_row',
    name: 'Rudern mit Widerstandsband',
    muscle_group: 'back',
    secondary_muscles: ['arms'],
    equipment: 'bands',
    location: 'home',
    tracking_type: 'bodyweight_reps',
    default_met: 4.5,
    illustration_key: 'back_row',
    cues: [
      'Band sicher um die Füße (sitzend) oder Türanker legen.',
      'Ellenbogen eng nach hinten ziehen, Schulterblätter fest zusammendrücken.',
      '1 Sekunde am Punkt der höchsten Spannung halten.',
    ],
    common_mistakes: [
      'Band am Rückweg ruckartig zurückschnellen lassen.',
      'Rundrücken während des Ziehens.',
    ],
    keywords: ['band rudern', 'widerstandsband', 'theraband', 'home', 'rücken'],
    default_rest_seconds: 60,
    default_reps_min: 12,
    default_reps_max: 18,
    default_duration_seconds: null,
  },
  {
    key: 'builtin:face_pulls',
    builtinId: 'face_pulls',
    name: 'Face Pulls (hintere Schulter & oberer Rücken)',
    muscle_group: 'back',
    secondary_muscles: ['shoulders'],
    equipment: 'cable',
    location: 'gym',
    tracking_type: 'weight_reps',
    default_met: 4.0,
    illustration_key: 'back_row',
    cues: [
      'Seil auf Stirnhöhe einstellen, Daumen zeigen zu dir.',
      'Seil Richtung Stirn/Ohren ziehen und am Ende die Hände nach außen rotieren.',
      'Langsam zurückführen – Qualität vor Gewicht!',
    ],
    common_mistakes: [
      'Zu hohes Gewicht und Zurücklehnen mit dem ganzen Körper.',
      'Ellenbogen hängen tief statt auf Schulterhöhe.',
    ],
    keywords: ['face pulls', 'hintere schulter', 'haltung', 'kabelzug'],
    default_rest_seconds: 60,
    default_reps_min: 12,
    default_reps_max: 15,
    default_duration_seconds: null,
  },

  // --- BEINE ---
  {
    key: 'builtin:leg_press',
    builtinId: 'leg_press',
    name: 'Beinpresse (45° / sitzend)',
    muscle_group: 'legs',
    secondary_muscles: ['core'],
    equipment: 'machine',
    location: 'gym',
    tracking_type: 'weight_reps',
    default_met: 5.5,
    illustration_key: 'legs_squat',
    cues: [
      'Füße schulterbreit mittig auf der Platte, Zehen leicht nach außen.',
      'Unterer Rücken und Gesäß bleiben während der gesamten Bewegung fest im Polster.',
      'Kontrolliert tief beugen, beim Hochdrücken Knie oben nie ganz durchdrücken!',
    ],
    common_mistakes: [
      'Knie am oberen Punkt komplett einrasten/durchstrecken.',
      'Unterer Rücken hebt unten vom Polster ab.',
    ],
    keywords: ['beinpresse', 'leg press', 'beine', 'quadrizeps', 'maschine'],
    default_rest_seconds: 120,
    default_reps_min: 8,
    default_reps_max: 12,
    default_duration_seconds: null,
  },
  {
    key: 'builtin:squat_barbell',
    builtinId: 'squat_barbell',
    name: 'Kniebeugen (Langhantel / Multipresse)',
    muscle_group: 'legs',
    secondary_muscles: ['core', 'back'],
    equipment: 'barbell',
    location: 'gym',
    tracking_type: 'weight_reps',
    default_met: 6.0,
    illustration_key: 'legs_squat',
    cues: [
      'Stange sicher auf dem oberen Rücken/Trapez, Core tief einatmen und fest machen.',
      'Hüfte und Knie gleichzeitig beugen – Knie laufen in Richtung der Fußspitzen.',
      'Aus dem gesamten Fuß (Ferse + Fußballen) stabil nach oben drücken.',
    ],
    common_mistakes: [
      'Knie fallen nach innen (Valgus).',
      'Fersen heben vom Boden ab.',
    ],
    keywords: ['kniebeugen', 'squat', 'squats', 'langhantel', 'beine'],
    default_rest_seconds: 120,
    default_reps_min: 6,
    default_reps_max: 10,
    default_duration_seconds: null,
  },
  {
    key: 'builtin:romanian_deadlift',
    builtinId: 'romanian_deadlift',
    name: 'Rumänisches Kreuzheben (RDL)',
    muscle_group: 'legs',
    secondary_muscles: ['back', 'core'],
    equipment: 'dumbbell',
    location: 'both',
    tracking_type: 'weight_reps',
    default_met: 5.5,
    illustration_key: 'legs_hinge',
    cues: [
      'Knie nur minimal gebeugt und Winkel konstant halten.',
      'Hüfte wie an einer Schnur gerade nach hinten schieben – Hanteln eng an den Beinen.',
      'Nur so tief gehen, wie der Rücken absolut gerade bleibt und die Beinrückseite dehnt.',
      'Hüfte kraftvoll nach vorne strecken und Gesäß oben anspannen.',
    ],
    common_mistakes: [
      'Unterer Rücken wird rund.',
      'Hanteln wandern weit weg von den Schienbeinen.',
    ],
    keywords: ['rdl', 'kreuzheben', 'beinbeuger', 'hamstrings', 'gesäß'],
    default_rest_seconds: 105,
    default_reps_min: 8,
    default_reps_max: 12,
    default_duration_seconds: null,
  },
  {
    key: 'builtin:leg_curl',
    builtinId: 'leg_curl',
    name: 'Beinbeuger (Gerät)',
    muscle_group: 'legs',
    secondary_muscles: [],
    equipment: 'machine',
    location: 'gym',
    tracking_type: 'weight_reps',
    default_met: 4.5,
    illustration_key: 'legs_extension',
    cues: [
      'Drehpunkt der Maschine exakt auf Höhe deines Kniegelenks ausrichten.',
      'Hüfte bleibt ruhig im Polster, Fersen kraftvoll anziehen.',
      'Langsam (2–3 Sek.) kontrolliert zurückführen.',
    ],
    common_mistakes: [
      'Hüfte hebt ab oder Gewicht wird mit Schwung angezogen.',
    ],
    keywords: ['beinbeuger', 'leg curl', 'hamstrings', 'beine', 'gerät'],
    default_rest_seconds: 75,
    default_reps_min: 10,
    default_reps_max: 15,
    default_duration_seconds: null,
  },
  {
    key: 'builtin:leg_extension',
    builtinId: 'leg_extension',
    name: 'Beinstrecker (Gerät)',
    muscle_group: 'legs',
    secondary_muscles: [],
    equipment: 'machine',
    location: 'gym',
    tracking_type: 'weight_reps',
    default_met: 4.5,
    illustration_key: 'legs_extension',
    cues: [
      'Rückenpolster so einstellen, dass Kniekehle bündig am Sitz abschließt.',
      'Fußpolster knapp über dem Sprunggelenk positionieren.',
      'Beine kontrolliert strecken, oben 1 Sekunde halten, langsam absenken.',
    ],
    common_mistakes: [
      'Beine ruckartig hochschleudern.',
    ],
    keywords: ['beinstrecker', 'leg extension', 'quadrizeps', 'oberschenkel'],
    default_rest_seconds: 75,
    default_reps_min: 10,
    default_reps_max: 15,
    default_duration_seconds: null,
  },
  {
    key: 'builtin:goblet_squat',
    builtinId: 'goblet_squat',
    name: 'Goblet Squat / Kniebeugen (Kurzhantel oder Bodyweight)',
    muscle_group: 'legs',
    secondary_muscles: ['core'],
    equipment: 'bodyweight',
    location: 'both',
    tracking_type: 'weight_reps',
    default_met: 5.5,
    illustration_key: 'legs_squat',
    cues: [
      'Kurzhantel (oder ohne Gewicht Hände) eng vor der Brust halten.',
      'Aufrechter Oberkörper, tief zwischen die Knie setzen.',
      'Knie bleiben stabil über den Fußspitzen.',
    ],
    common_mistakes: [
      'Oberkörper kippt weit nach vorne ab.',
    ],
    keywords: ['goblet squat', 'kniebeugen', 'home', 'beine', 'bodyweight'],
    default_rest_seconds: 75,
    default_reps_min: 10,
    default_reps_max: 15,
    default_duration_seconds: null,
  },
  {
    key: 'builtin:lunges',
    builtinId: 'lunges',
    name: 'Ausfallschritte / Bulgarian Split Squats',
    muscle_group: 'legs',
    secondary_muscles: ['core'],
    equipment: 'dumbbell',
    location: 'both',
    tracking_type: 'weight_reps',
    default_met: 5.5,
    illustration_key: 'legs_squat',
    cues: [
      'Großer, stabiler Schritt – vorderes Knie bleibt über dem Mittelfuß.',
      'Hinteres Knie kontrolliert Richtung Boden senken, Oberkörper aufrecht.',
      'Über die vordere Ferse kraftvoll hochdrücken.',
    ],
    common_mistakes: [
      'Zu schmaler Stand (Seiltänzer-Linie) → Wackeligkeit.',
    ],
    keywords: ['ausfallschritte', 'lunges', 'split squat', 'beine', 'gesäß'],
    default_rest_seconds: 75,
    default_reps_min: 8,
    default_reps_max: 12,
    default_duration_seconds: null,
  },

  // --- SCHULTERN ---
  {
    key: 'builtin:shoulder_press',
    builtinId: 'shoulder_press',
    name: 'Schulterdrücken (Kurzhantel / Maschine)',
    muscle_group: 'shoulders',
    secondary_muscles: ['arms'],
    equipment: 'dumbbell',
    location: 'both',
    tracking_type: 'weight_reps',
    default_met: 4.8,
    illustration_key: 'shoulders_press',
    cues: [
      'Aufrecht sitzen, Bauch anspannen gegen starkes Hohlkreuz.',
      'Ellenbogen leicht vor dem Körper (ca. 30° nach vorn, schont die Schulter).',
      'Sauber über Kopf drücken und kontrolliert bis Ohrhöhe absenken.',
    ],
    common_mistakes: [
      'Stark ins Hohlkreuz ausweichen, um schweres Gewicht hochzubekommen.',
    ],
    keywords: ['schulterdrücken', 'shoulder press', 'overhead press', 'schultern'],
    default_rest_seconds: 90,
    default_reps_min: 8,
    default_reps_max: 12,
    default_duration_seconds: null,
  },
  {
    key: 'builtin:lateral_raise',
    builtinId: 'lateral_raise',
    name: 'Seitheben (Kurzhantel / Kabelzug)',
    muscle_group: 'shoulders',
    secondary_muscles: [],
    equipment: 'dumbbell',
    location: 'both',
    tracking_type: 'weight_reps',
    default_met: 4.0,
    illustration_key: 'shoulders_raise',
    cues: [
      'Arme leicht gebeugt, minimal nach vorne (ca. 15–20° vor die Körperlinie) anheben.',
      'Bewegung aus den Ellenbogen führen bis maximal Schulterhöhe.',
      'Langsam absenken ohne Schwung aus der Hüfte.',
    ],
    common_mistakes: [
      'Zu schweres Gewicht und Hochreißen mit dem ganzen Oberkörper.',
      'Schultern zu den Ohren hochziehen.',
    ],
    keywords: ['seitheben', 'lateral raise', 'seitliche schulter', 'schultern'],
    default_rest_seconds: 60,
    default_reps_min: 12,
    default_reps_max: 16,
    default_duration_seconds: null,
  },

  // --- ARME ---
  {
    key: 'builtin:biceps_curl',
    builtinId: 'biceps_curl',
    name: 'Bizeps-Curls (Kurzhantel / SZ / Kabel)',
    muscle_group: 'arms',
    secondary_muscles: [],
    equipment: 'dumbbell',
    location: 'both',
    tracking_type: 'weight_reps',
    default_met: 4.0,
    illustration_key: 'arms_curl',
    cues: [
      'Oberarme bleiben ruhig neben dem Oberkörper fixiert.',
      'Gewicht kontrolliert nach oben curlen und Bizeps oben kurz anspannen.',
      'Langsam bis fast zur vollen Streckung ablassen.',
    ],
    common_mistakes: [
      'Ellenbogen weit nach vorne schwingen oder Schwung aus dem unteren Rücken holen.',
    ],
    keywords: ['bizeps', 'curls', 'biceps curl', 'arme', 'hammer curl'],
    default_rest_seconds: 60,
    default_reps_min: 10,
    default_reps_max: 14,
    default_duration_seconds: null,
  },
  {
    key: 'builtin:triceps_pushdown',
    builtinId: 'triceps_pushdown',
    name: 'Trizepsdrücken am Kabelzug',
    muscle_group: 'arms',
    secondary_muscles: [],
    equipment: 'cable',
    location: 'gym',
    tracking_type: 'weight_reps',
    default_met: 4.0,
    illustration_key: 'arms_triceps',
    cues: [
      'Leicht nach vorne gelehnt stehen, Oberarme fest an den Rippen fixieren.',
      'Nur die Unterarme nach unten strecken (Seil unten leicht auseinanderziehen).',
      'Kontrolliert bis knapp über 90° zurückführen.',
    ],
    common_mistakes: [
      'Oberarme wandern mit nach oben/unten oder Schultern lehnen aufs Gewicht.',
    ],
    keywords: ['trizeps', 'pushdown', 'kabelzug', 'seil', 'arme'],
    default_rest_seconds: 60,
    default_reps_min: 10,
    default_reps_max: 15,
    default_duration_seconds: null,
  },
  {
    key: 'builtin:triceps_dips_bench',
    builtinId: 'triceps_dips_bench',
    name: 'Trizeps-Dips (Bank / Stuhl / Gerät)',
    muscle_group: 'arms',
    secondary_muscles: ['chest', 'shoulders'],
    equipment: 'bodyweight',
    location: 'both',
    tracking_type: 'bodyweight_reps',
    default_met: 4.8,
    illustration_key: 'arms_triceps',
    cues: [
      'Schultern aktiv weg von den Ohren drücken.',
      'Ellenbogen zeigen nach hinten, kontrolliert auf ca. 90° absenken.',
      'Sauber über den Trizeps wieder hochdrücken.',
    ],
    common_mistakes: [
      'Zu tief absinken, sodass die Schulter nach vorne kippt.',
    ],
    keywords: ['dips', 'trizeps', 'bank dips', 'home', 'arme'],
    default_rest_seconds: 75,
    default_reps_min: 8,
    default_reps_max: 15,
    default_duration_seconds: null,
  },

  // --- CORE ---
  {
    key: 'builtin:plank',
    builtinId: 'plank',
    name: 'Plank (Unterarmstütz)',
    muscle_group: 'core',
    secondary_muscles: ['shoulders'],
    equipment: 'bodyweight',
    location: 'both',
    tracking_type: 'duration',
    default_met: 3.8,
    illustration_key: 'core_plank',
    cues: [
      'Ellenbogen direkt unter den Schultern, Körper bildet eine gerade Linie.',
      'Gesäß anspannen und Becken leicht einrollen (kein Hohlkreuz!).',
      'Ruhig und gleichmäßig weiteratmen.',
    ],
    common_mistakes: [
      'Hüfte sinkt Richtung Boden ab oder Luft wird angehalten.',
    ],
    keywords: ['plank', 'unterarmstütz', 'bauch', 'core', 'home'],
    default_rest_seconds: 45,
    default_reps_min: null,
    default_reps_max: null,
    default_duration_seconds: 45,
  },
  {
    key: 'builtin:cable_crunch',
    builtinId: 'cable_crunch',
    name: 'Bauchpresse / Kabelzug-Crunches',
    muscle_group: 'core',
    secondary_muscles: [],
    equipment: 'cable',
    location: 'gym',
    tracking_type: 'weight_reps',
    default_met: 4.0,
    illustration_key: 'core_crunch',
    cues: [
      'Hüfte bleibt stabil, die Bewegung kommt aus dem Einrollen der Brustwirbelsäule.',
      'Beim Einrollen bewusst ausatmen und Bauch fest kontrahieren.',
      'Kontrolliert wieder öffnen.',
    ],
    common_mistakes: [
      'Aus der Hüfte klappen statt den Bauch wirklich einzurollen.',
    ],
    keywords: ['bauch', 'crunch', 'kabelzug', 'bauchmaschine', 'abs', 'core'],
    default_rest_seconds: 60,
    default_reps_min: 12,
    default_reps_max: 18,
    default_duration_seconds: null,
  },

  // --- CARDIO & MOBILITY ---
  {
    key: 'builtin:treadmill_incline',
    builtinId: 'treadmill_incline',
    name: 'Laufband (Steigungs-Gehen / Joggen)',
    muscle_group: 'cardio',
    secondary_muscles: ['legs'],
    equipment: 'cardio_machine',
    location: 'gym',
    tracking_type: 'distance_duration',
    default_met: 6.5,
    illustration_key: 'cardio_run',
    cues: [
      'Aufrecht gehen/laufen, Arme locker mitschwingen – nicht am Handlauf festklammern.',
      'Gleichmäßige Atmung im gewählten Pulsbereich.',
    ],
    common_mistakes: [
      'Am Display festhalten bei hoher Steigung (reduziert den Trainingseffekt stark).',
    ],
    keywords: ['laufband', 'treadmill', 'cardio', 'gehen', 'steigung', 'joggen'],
    default_rest_seconds: 60,
    default_reps_min: null,
    default_reps_max: null,
    default_duration_seconds: 900,
  },
  {
    key: 'builtin:ergometer_bike',
    builtinId: 'ergometer_bike',
    name: 'Ergometer / Crosstrainer / Rudergerät',
    muscle_group: 'cardio',
    secondary_muscles: ['legs', 'full_body'],
    equipment: 'cardio_machine',
    location: 'gym',
    tracking_type: 'distance_duration',
    default_met: 7.0,
    illustration_key: 'cardio_bike',
    cues: [
      'Sitzhöhe so einstellen, dass das Bein unten minimal gebeugt bleibt.',
      'Konstante Trittfrequenz (z. B. 70–85 U/min) statt zu schwerem Drücken.',
    ],
    common_mistakes: [
      'Sitz zu tief → unnötige Kniebelastung.',
    ],
    keywords: ['ergometer', 'fahrrad', 'crosstrainer', 'rudergerät', 'cardio'],
    default_rest_seconds: 60,
    default_reps_min: null,
    default_reps_max: null,
    default_duration_seconds: 900,
  },
  {
    key: 'builtin:mobility_warmup',
    builtinId: 'mobility_warmup',
    name: 'Gelenk-Warm-up & Mobilität (Schulter/Hüfte)',
    muscle_group: 'mobility',
    secondary_muscles: ['full_body'],
    equipment: 'bodyweight',
    location: 'both',
    tracking_type: 'duration',
    default_met: 2.8,
    illustration_key: 'mobility_stretch',
    cues: [
      'Armkreisen, Brustwirbelsäulen-Rotation & tiefe Hüftmobilisation ruhig ausführen.',
      'Nie ruckartig federn – kontrolliert in den vollen Bewegungsradius arbeiten.',
    ],
    common_mistakes: [
      'Kalt direkt ins Maximalgewicht springen ohne 3–5 Minuten Mobilisation.',
    ],
    keywords: ['warmup', 'aufwärmen', 'mobility', 'dehnen', 'schultern', 'hüfte'],
    default_rest_seconds: 30,
    default_reps_min: null,
    default_reps_max: null,
    default_duration_seconds: 300,
  },

  // --- ERWEITERTE GYM-KLASSIKER (KLIMMZÜGE, DIPS, MASCHINEN & ISOLATION) ---
  {
    key: 'builtin:assisted_pullup_hammer',
    builtinId: 'assisted_pullup_hammer',
    name: 'Klimmzug im Hammergriff mit Unterstützung (Maschine)',
    muscle_group: 'back',
    secondary_muscles: ['arms', 'shoulders'],
    equipment: 'machine',
    location: 'gym',
    tracking_type: 'weight_reps',
    default_met: 5.5,
    illustration_key: 'back_pull',
    cues: [
      'Neutralen Parallel-/Hammergriff wählen (Handflächen zeigen zueinander – besonders gelenkschonend).',
      'Knie oder Füße stabil auf das Unterstützungs-Polster stellen, Rumpf leicht anspannen.',
      'Schulterblätter zuerst nach unten ziehen, dann Brust kontrolliert Richtung Griffe hochziehen.',
      'Langsam bis in die volle Streckung absenken (Hinweis: Weniger Unterstützungsgewicht = schwerer!).',
    ],
    common_mistakes: [
      'Aus den Knien nach oben abspringen oder Schultern zu den Ohren ziehen.',
      'Nur halb absenken statt sauber die Arme zu strecken.',
    ],
    keywords: [
      'klimmzug',
      'klimmzüge',
      'hammergriff',
      'neutralgriff',
      'parallelgriff',
      'unterstützung',
      'unterstützt',
      'assisted',
      'pullup',
      'pull up',
      'chinup',
      'maschine',
      'gravitron',
      'rücken',
      'lat',
    ],
    default_rest_seconds: 105,
    default_reps_min: 6,
    default_reps_max: 12,
    default_duration_seconds: null,
  },
  {
    key: 'builtin:assisted_pullup_wide',
    builtinId: 'assisted_pullup_wide',
    name: 'Klimmzüge mit Unterstützung (Maschine · Ober- / Untergriff)',
    muscle_group: 'back',
    secondary_muscles: ['arms'],
    equipment: 'machine',
    location: 'gym',
    tracking_type: 'weight_reps',
    default_met: 5.5,
    illustration_key: 'back_pull',
    cues: [
      'Im weiten Obergriff (Fokus Lat) oder schulterbreiten Untergriff (mehr Bizeps) greifen.',
      'Brust stolz Richtung Stange ziehen, Ellenbogen bewusst nach unten führen.',
      'Kontrolliert ablassen – weniger Hilfsgewicht bedeutet mehr Trainingsfortschritt.',
    ],
    common_mistakes: [
      'Schwung aus der Hüfte holen oder Kinn überstrecken.',
    ],
    keywords: [
      'klimmzug',
      'klimmzüge',
      'unterstützung',
      'assisted',
      'pullup',
      'chinup',
      'obergriff',
      'untergriff',
      'maschine',
      'rücken',
    ],
    default_rest_seconds: 105,
    default_reps_min: 6,
    default_reps_max: 12,
    default_duration_seconds: null,
  },
  {
    key: 'builtin:pullups_free',
    builtinId: 'pullups_free',
    name: 'Klimmzüge (frei an der Stange)',
    muscle_group: 'back',
    secondary_muscles: ['arms', 'core'],
    equipment: 'bodyweight',
    location: 'both',
    tracking_type: 'bodyweight_reps',
    default_met: 6.5,
    illustration_key: 'back_pull',
    cues: [
      'Aktiv aus den Schultern hängen, Bauch anspannen gegen Pendeln.',
      'Ellenbogen Richtung Hüfte nach unten ziehen bis Kinn über der Stange ist.',
      'Kontrolliert in den kompletten Aushang zurückgehen.',
    ],
    common_mistakes: [
      'Kipping/Schwung aus den Beinen und halbe Wiederholungen.',
    ],
    keywords: ['klimmzug', 'klimmzüge', 'pullups', 'pull ups', 'chinups', 'stange', 'calisthenics'],
    default_rest_seconds: 120,
    default_reps_min: 5,
    default_reps_max: 12,
    default_duration_seconds: null,
  },
  {
    key: 'builtin:assisted_dips',
    builtinId: 'assisted_dips',
    name: 'Dips mit Unterstützung (Maschine / Barren)',
    muscle_group: 'chest',
    secondary_muscles: ['arms', 'shoulders'],
    equipment: 'machine',
    location: 'gym',
    tracking_type: 'weight_reps',
    default_met: 5.2,
    illustration_key: 'arms_triceps',
    cues: [
      'Aufrecht = mehr Trizeps, leicht nach vorne gelehnt = mehr untere Brust.',
      'Schultern aktiv nach unten drücken, kontrolliert bis ca. 90° Ellenbogenwinkel absenken.',
      'Kraftvoll hochdrücken ohne die Schultern hochzuziehen.',
    ],
    common_mistakes: [
      'Zu tief absacken, sodass die Schulter nach vorne wegkippt.',
    ],
    keywords: ['dips', 'dip', 'unterstützung', 'assisted', 'maschine', 'barren', 'trizeps', 'brust'],
    default_rest_seconds: 90,
    default_reps_min: 8,
    default_reps_max: 12,
    default_duration_seconds: null,
  },
  {
    key: 'builtin:pec_deck_machine',
    builtinId: 'pec_deck_machine',
    name: 'Butterfly (Maschine / Pec Deck)',
    muscle_group: 'chest',
    secondary_muscles: ['shoulders'],
    equipment: 'machine',
    location: 'gym',
    tracking_type: 'weight_reps',
    default_met: 4.5,
    illustration_key: 'chest_fly',
    cues: [
      'Sitzhöhe so einstellen, dass Griffe/Armpolster auf Brusthöhe liegen.',
      'Brust raus, Schultern bleiben hinten im Polster.',
      'Arme vor der Brust zusammenführen, 1 Sekunde halten und langsam öffnen.',
    ],
    common_mistakes: [
      'Schultern nach vorne mitziehen statt die Brust arbeiten zu lassen.',
    ],
    keywords: ['butterfly', 'pec deck', 'brustmaschine', 'fliegende', 'brust', 'maschine'],
    default_rest_seconds: 60,
    default_reps_min: 10,
    default_reps_max: 15,
    default_duration_seconds: null,
  },
  {
    key: 'builtin:incline_chest_machine',
    builtinId: 'incline_chest_machine',
    name: 'Schrägbankpresse (Maschine / Multipresse)',
    muscle_group: 'chest',
    secondary_muscles: ['shoulders', 'arms'],
    equipment: 'machine',
    location: 'gym',
    tracking_type: 'weight_reps',
    default_met: 5.0,
    illustration_key: 'chest_press',
    cues: [
      'Schulterblätter fest ins Polster drücken, Brust anheben.',
      'Kontrolliert schräg nach oben drücken, langsam absenken bis zur Dehnung.',
    ],
    common_mistakes: [
      'Gesäß hebt vom Sitz ab oder Ellenbogen wandern zu weit hoch.',
    ],
    keywords: ['schrägbankpresse', 'schrägbank', 'incline press', 'multipresse', 'smith', 'obere brust', 'maschine'],
    default_rest_seconds: 90,
    default_reps_min: 8,
    default_reps_max: 12,
    default_duration_seconds: null,
  },
  {
    key: 'builtin:db_bench_press',
    builtinId: 'db_bench_press',
    name: 'Bankdrücken (Kurzhanteln)',
    muscle_group: 'chest',
    secondary_muscles: ['shoulders', 'arms'],
    equipment: 'dumbbell',
    location: 'both',
    tracking_type: 'weight_reps',
    default_met: 5.2,
    illustration_key: 'chest_press',
    cues: [
      'Füße stabil am Boden, Schulterblätter zusammenziehen.',
      'Kurzhanteln kontrolliert neben die Brust absenken (Ellenbogen ca. 45°).',
      'Sauber nach oben zusammenführen ohne die Hanteln aneinanderzuschlagen.',
    ],
    common_mistakes: [
      'Unterarme kippen nach innen weg.',
    ],
    keywords: ['bankdrücken', 'kurzhantel', 'flachbank', 'dumbbell press', 'kh bankdrücken', 'brust'],
    default_rest_seconds: 90,
    default_reps_min: 8,
    default_reps_max: 12,
    default_duration_seconds: null,
  },
  {
    key: 'builtin:lat_pulldown_close',
    builtinId: 'lat_pulldown_close',
    name: 'Latzug eng (Hammergriff / V-Griff)',
    muscle_group: 'back',
    secondary_muscles: ['arms'],
    equipment: 'cable',
    location: 'gym',
    tracking_type: 'weight_reps',
    default_met: 5.0,
    illustration_key: 'back_pull',
    cues: [
      'Engen V-Griff / Parallelgriff nutzen, leicht zurücklehnen (ca. 10–15°).',
      'Ellenbogen eng am Körper nach unten Richtung Hüfte ziehen.',
      'Oben bewusst weit in die Lat-Dehnung strecken.',
    ],
    common_mistakes: [
      'Weit nach hinten kippen und aus dem Schwung reißen.',
    ],
    keywords: ['latzug', 'eng', 'hammergriff', 'v-griff', 'neutralgriff', 'rücken', 'lat', 'kabelzug'],
    default_rest_seconds: 90,
    default_reps_min: 8,
    default_reps_max: 12,
    default_duration_seconds: null,
  },
  {
    key: 'builtin:t_bar_row',
    builtinId: 't_bar_row',
    name: 'T-Bar Rudern / Brustgestütztes Rudern (Maschine)',
    muscle_group: 'back',
    secondary_muscles: ['arms', 'shoulders'],
    equipment: 'machine',
    location: 'gym',
    tracking_type: 'weight_reps',
    default_met: 5.2,
    illustration_key: 'back_row',
    cues: [
      'Brust fest auf dem Polster halten (entlastet den unteren Rücken).',
      'Griffe kontrolliert nach hinten ziehen, Schulterblätter zusammenführen.',
      'Arme vorne sauber strecken ohne das Polster zu verlassen.',
    ],
    common_mistakes: [
      'Brust hebt bei jeder Wiederholung vom Polster ab.',
    ],
    keywords: ['t-bar', 'tbar', 'rudern', 'brustgestützt', 'chest supported', 'rückenmaschine', 'maschine'],
    default_rest_seconds: 90,
    default_reps_min: 8,
    default_reps_max: 12,
    default_duration_seconds: null,
  },
  {
    key: 'builtin:straight_arm_pulldown',
    builtinId: 'straight_arm_pulldown',
    name: 'Überzüge am Kabelzug (Straight-Arm Pulldown)',
    muscle_group: 'back',
    secondary_muscles: ['core'],
    equipment: 'cable',
    location: 'gym',
    tracking_type: 'weight_reps',
    default_met: 4.5,
    illustration_key: 'back_pull',
    cues: [
      'Leicht vorgebeugt stehen, Arme fast gestreckt (Ellenbogen minimal gebeugt fixieren).',
      'Stange oder Seil im Bogen bis zu den Oberschenkeln nach unten ziehen.',
      'Langsam hochführen bis der Lat oben schön gedehnt ist.',
    ],
    common_mistakes: [
      'Ellenbogen stark beugen (wird dann zum Trizepsdrücken).',
    ],
    keywords: ['überzüge', 'pullover', 'straight arm', 'lat', 'kabelzug', 'rücken'],
    default_rest_seconds: 60,
    default_reps_min: 10,
    default_reps_max: 15,
    default_duration_seconds: null,
  },
  {
    key: 'builtin:reverse_butterfly',
    builtinId: 'reverse_butterfly',
    name: 'Reverse Butterfly (hintere Schulter · Maschine)',
    muscle_group: 'shoulders',
    secondary_muscles: ['back'],
    equipment: 'machine',
    location: 'gym',
    tracking_type: 'weight_reps',
    default_met: 4.0,
    illustration_key: 'shoulders_raise',
    cues: [
      'Brust an das Polster, Griffe auf Schulterhöhe (neutraler Griff oft am angenehmsten).',
      'Arme weit nach hinten-außen führen – nicht einfach die Schulterblätter zusammenklemmen.',
      'Langsam zurückführen.',
    ],
    common_mistakes: [
      'Zu viel Gewicht und starkes Zurücklehnen.',
    ],
    keywords: ['reverse butterfly', 'reverse fly', 'hintere schulter', 'rear delt', 'maschine', 'rücken'],
    default_rest_seconds: 60,
    default_reps_min: 12,
    default_reps_max: 16,
    default_duration_seconds: null,
  },
  {
    key: 'builtin:back_extension',
    builtinId: 'back_extension',
    name: 'Rückenstrecker / Hyperextensions',
    muscle_group: 'back',
    secondary_muscles: ['legs', 'core'],
    equipment: 'machine',
    location: 'gym',
    tracking_type: 'weight_reps',
    default_met: 4.5,
    illustration_key: 'legs_hinge',
    cues: [
      'Polster knapp unterhalb der Hüftknochen einstellen, sodass die Hüfte frei abknicken kann.',
      'Kontrolliert absenken und nur bis zur geraden Körperlinie aufrichten (kein Überstrecken!).',
      'Gesäß und unteren Rücken oben kurz anspannen.',
    ],
    common_mistakes: [
      'Oben stark ins Hohlkreuz überstrecken.',
    ],
    keywords: ['rückenstrecker', 'hyperextension', 'hyperextensions', 'unterer rücken', 'lower back'],
    default_rest_seconds: 75,
    default_reps_min: 10,
    default_reps_max: 15,
    default_duration_seconds: null,
  },
  {
    key: 'builtin:deadlift_barbell',
    builtinId: 'deadlift_barbell',
    name: 'Kreuzheben (Langhantel konventionell)',
    muscle_group: 'back',
    secondary_muscles: ['legs', 'core'],
    equipment: 'barbell',
    location: 'gym',
    tracking_type: 'weight_reps',
    default_met: 6.0,
    illustration_key: 'legs_hinge',
    cues: [
      'Stange über der Mitte des Fußes, Schienbeine berühren die Stange, Rücken absolut gerade.',
      'Bauch fest unter Spannung, Lat anspannen („Stange in die Beine ziehen“).',
      'Boden mit den Beinen wegdrücken und Hüfte oben sauber strecken.',
    ],
    common_mistakes: [
      'Mit rundem unteren Rücken anreißen.',
    ],
    keywords: ['kreuzheben', 'deadlift', 'langhantel', 'rücken', 'beine', 'ganzkörper'],
    default_rest_seconds: 150,
    default_reps_min: 5,
    default_reps_max: 8,
    default_duration_seconds: null,
  },
  {
    key: 'builtin:shrugs',
    builtinId: 'shrugs',
    name: 'Schulterheben / Shrugs (Nacken)',
    muscle_group: 'shoulders',
    secondary_muscles: ['back'],
    equipment: 'dumbbell',
    location: 'both',
    tracking_type: 'weight_reps',
    default_met: 4.0,
    illustration_key: 'shoulders_raise',
    cues: [
      'Arme lang lassen, Schultern gerade nach oben Richtung Ohren ziehen (nicht kreisen!).',
      'Oben 1 Sekunde halten und langsam komplett absenken.',
    ],
    common_mistakes: [
      'Schultern unter schwerer Last nach hinten kreisen.',
    ],
    keywords: ['shrugs', 'nacken', 'trapez', 'schulterheben', 'kurzhantel', 'langhantel'],
    default_rest_seconds: 60,
    default_reps_min: 10,
    default_reps_max: 15,
    default_duration_seconds: null,
  },
  {
    key: 'builtin:hack_squat',
    builtinId: 'hack_squat',
    name: 'Hack Squat / Pendulum Squat (Maschine)',
    muscle_group: 'legs',
    secondary_muscles: ['core'],
    equipment: 'machine',
    location: 'gym',
    tracking_type: 'weight_reps',
    default_met: 5.8,
    illustration_key: 'legs_squat',
    cues: [
      'Rücken und Becken bleiben durchgehend fest am Polster.',
      'Kontrolliert tief absenken bis mindestens 90° Kniebeugung.',
      'Kraftvoll hochdrücken, Knie oben nicht komplett einrasten.',
    ],
    common_mistakes: [
      'Fersen heben unten von der Platte ab.',
    ],
    keywords: ['hack squat', 'hacksquat', 'pendulum', 'kniebeugenmaschine', 'beine', 'quadrizeps'],
    default_rest_seconds: 120,
    default_reps_min: 8,
    default_reps_max: 12,
    default_duration_seconds: null,
  },
  {
    key: 'builtin:hip_thrust',
    builtinId: 'hip_thrust',
    name: 'Hip Thrust / Gesäßbrücke (Maschine / Langhantel)',
    muscle_group: 'legs',
    secondary_muscles: ['core'],
    equipment: 'machine',
    location: 'gym',
    tracking_type: 'weight_reps',
    default_met: 5.0,
    illustration_key: 'legs_hinge',
    cues: [
      'Schienbeine stehen am obersten Punkt senkrecht zum Boden.',
      'Blick leicht nach vorne (Kinn Richtung Brust), Hüfte voll strecken & Gesäß 1 Sek. anspannen.',
    ],
    common_mistakes: [
      'Aus dem unteren Rücken ins Hohlkreuz überstrecken statt aus dem Gesäß.',
    ],
    keywords: ['hip thrust', 'glute bridge', 'gesäß', 'po', 'booty', 'beine', 'maschine'],
    default_rest_seconds: 90,
    default_reps_min: 8,
    default_reps_max: 12,
    default_duration_seconds: null,
  },
  {
    key: 'builtin:calf_raise_standing',
    builtinId: 'calf_raise_standing',
    name: 'Wadenheben stehend (Maschine / Beinpresse)',
    muscle_group: 'legs',
    secondary_muscles: [],
    equipment: 'machine',
    location: 'gym',
    tracking_type: 'weight_reps',
    default_met: 4.0,
    illustration_key: 'legs_extension',
    cues: [
      'Unten 1–2 Sekunden volle Dehnung der Wade zulassen (kein schnelles Federn!).',
      'Kontrolliert ganz hoch auf die Fußballen drücken und kurz halten.',
    ],
    common_mistakes: [
      'Schnelles Hoch-und-Runter-Wippen aus der Achillessehne.',
    ],
    keywords: ['wadenheben', 'waden', 'calf raise', 'calves', 'stehend', 'beine', 'maschine'],
    default_rest_seconds: 60,
    default_reps_min: 10,
    default_reps_max: 16,
    default_duration_seconds: null,
  },
  {
    key: 'builtin:calf_raise_seated',
    builtinId: 'calf_raise_seated',
    name: 'Wadenheben sitzend (Maschine)',
    muscle_group: 'legs',
    secondary_muscles: [],
    equipment: 'machine',
    location: 'gym',
    tracking_type: 'weight_reps',
    default_met: 3.8,
    illustration_key: 'legs_extension',
    cues: [
      'Fersen tief absenken für volle Dehnung, dann sauber nach oben drücken.',
      'Langsames Tempo für maximalen Reiz auf den tiefen Wadenmuskel (Soleus).',
    ],
    common_mistakes: [
      'Zu kurze, federnde Bewegungen.',
    ],
    keywords: ['wadenheben', 'waden', 'sitzend', 'seated calf', 'beine', 'maschine'],
    default_rest_seconds: 60,
    default_reps_min: 12,
    default_reps_max: 18,
    default_duration_seconds: null,
  },
  {
    key: 'builtin:hip_abduction',
    builtinId: 'hip_abduction',
    name: 'Abduktoren (Maschine · Hüfte nach außen)',
    muscle_group: 'legs',
    secondary_muscles: [],
    equipment: 'machine',
    location: 'gym',
    tracking_type: 'weight_reps',
    default_met: 4.0,
    illustration_key: 'legs_extension',
    cues: [
      'Ruhig sitzen (leicht nach vorne gelehnt trifft das Gesäß oft noch besser).',
      'Beine kontrolliert nach außen drücken, kurz halten, langsam zusammenführen.',
    ],
    common_mistakes: [
      'Gewichtsplatten mit Schwung aufeinanderknallen lassen.',
    ],
    keywords: ['abduktoren', 'abduktor', 'abduction', 'gesäß', 'hüfte', 'beine', 'maschine'],
    default_rest_seconds: 60,
    default_reps_min: 12,
    default_reps_max: 18,
    default_duration_seconds: null,
  },
  {
    key: 'builtin:hip_adduction',
    builtinId: 'hip_adduction',
    name: 'Adduktoren (Maschine · Oberschenkel-Innenseite)',
    muscle_group: 'legs',
    secondary_muscles: [],
    equipment: 'machine',
    location: 'gym',
    tracking_type: 'weight_reps',
    default_met: 4.0,
    illustration_key: 'legs_extension',
    cues: [
      'Angenehme Start-Dehnung wählen, Beine kontrolliert zusammendrücken.',
      'Langsam in die Öffnung zurückführen.',
    ],
    common_mistakes: [
      'Ruckartiges Öffnen mit zu viel Gewicht.',
    ],
    keywords: ['adduktoren', 'adduktor', 'adduction', 'innenschenkel', 'beine', 'maschine'],
    default_rest_seconds: 60,
    default_reps_min: 12,
    default_reps_max: 18,
    default_duration_seconds: null,
  },
  {
    key: 'builtin:shoulder_press_machine',
    builtinId: 'shoulder_press_machine',
    name: 'Schulterpresse (Gerät / Maschine)',
    muscle_group: 'shoulders',
    secondary_muscles: ['arms'],
    equipment: 'machine',
    location: 'gym',
    tracking_type: 'weight_reps',
    default_met: 4.8,
    illustration_key: 'shoulders_press',
    cues: [
      'Sitz so einstellen, dass die Griffe etwa auf Ohr-/Schulterhöhe starten.',
      'Rücken fest ans Polster, kontrolliert nach oben drücken ohne Ellenbogen einzurasten.',
    ],
    common_mistakes: [
      'Hohlkreuz machen oder Griffe unten aufsetzen lassen.',
    ],
    keywords: ['schulterpresse', 'schultermaschine', 'shoulder press', 'schultern', 'maschine', 'gerät'],
    default_rest_seconds: 90,
    default_reps_min: 8,
    default_reps_max: 12,
    default_duration_seconds: null,
  },
  {
    key: 'builtin:cable_lateral_raise',
    builtinId: 'cable_lateral_raise',
    name: 'Seitheben am Kabelzug / Maschine',
    muscle_group: 'shoulders',
    secondary_muscles: [],
    equipment: 'cable',
    location: 'gym',
    tracking_type: 'weight_reps',
    default_met: 4.0,
    illustration_key: 'shoulders_raise',
    cues: [
      'Kabelzug auf Handgelenkshöhe einstellen für konstante Spannung über den gesamten Weg.',
      'Arm leicht vor der Körperlinie bis Schulterhöhe anheben und langsam absenken.',
    ],
    common_mistakes: [
      'Mit dem Oberkörper seitlich wegschwingen.',
    ],
    keywords: ['seitheben', 'kabelzug', 'seithebemaschine', 'lateral raise', 'seitliche schulter'],
    default_rest_seconds: 60,
    default_reps_min: 12,
    default_reps_max: 16,
    default_duration_seconds: null,
  },
  {
    key: 'builtin:hammer_curls',
    builtinId: 'hammer_curls',
    name: 'Hammer-Curls (Kurzhantel / Seil)',
    muscle_group: 'arms',
    secondary_muscles: [],
    equipment: 'dumbbell',
    location: 'both',
    tracking_type: 'weight_reps',
    default_met: 4.0,
    illustration_key: 'arms_curl',
    cues: [
      'Neutraler Hammergriff (Daumen zeigen nach oben) – trainiert Bizeps & Unterarme.',
      'Oberarme ruhig neben den Rippen fixieren, kontrolliert hoch- und runterführen.',
    ],
    common_mistakes: [
      'Schwung aus der Hüfte holen.',
    ],
    keywords: ['hammer curls', 'hammercurls', 'hammergriff', 'bizeps', 'unterarm', 'arme', 'curls'],
    default_rest_seconds: 60,
    default_reps_min: 10,
    default_reps_max: 14,
    default_duration_seconds: null,
  },
  {
    key: 'builtin:preacher_curl',
    builtinId: 'preacher_curl',
    name: 'Scott-Curls / Bizeps-Maschine (Preacher Curl)',
    muscle_group: 'arms',
    secondary_muscles: [],
    equipment: 'machine',
    location: 'gym',
    tracking_type: 'weight_reps',
    default_met: 4.0,
    illustration_key: 'arms_curl',
    cues: [
      'Achseln bündig am Polster ablegen, Oberarme bleiben voll aufliegend.',
      'Kontrolliert curlen und langsam bis kurz vor voller Streckung ablassen.',
    ],
    common_mistakes: [
      'Schultern nach hinten reißen oder Arme unten ruckartig fallen lassen.',
    ],
    keywords: ['scott curls', 'preacher curl', 'bizepsmaschine', 'bizeps', 'sz', 'arme', 'maschine'],
    default_rest_seconds: 60,
    default_reps_min: 8,
    default_reps_max: 12,
    default_duration_seconds: null,
  },
  {
    key: 'builtin:cable_biceps_curl',
    builtinId: 'cable_biceps_curl',
    name: 'Bizeps-Curls am Kabelzug',
    muscle_group: 'arms',
    secondary_muscles: [],
    equipment: 'cable',
    location: 'gym',
    tracking_type: 'weight_reps',
    default_met: 4.0,
    illustration_key: 'arms_curl',
    cues: [
      'Gerade Stange, SZ-Griff oder Seil unten einhängen, Ellenbogen eng am Körper.',
      'Gleichmäßige Spannung bis ganz nach oben und langsam zurück.',
    ],
    common_mistakes: [
      'Ellenbogen weit nach vorne ziehen.',
    ],
    keywords: ['kabelzug curls', 'bizeps', 'cable curl', 'arme', 'kabel'],
    default_rest_seconds: 60,
    default_reps_min: 10,
    default_reps_max: 15,
    default_duration_seconds: null,
  },
  {
    key: 'builtin:overhead_triceps_ext',
    builtinId: 'overhead_triceps_ext',
    name: 'Trizeps über Kopf (Kabelzug / Kurzhantel / French Press)',
    muscle_group: 'arms',
    secondary_muscles: [],
    equipment: 'cable',
    location: 'both',
    tracking_type: 'weight_reps',
    default_met: 4.0,
    illustration_key: 'arms_triceps',
    cues: [
      'Ellenbogen stabil über bzw. neben dem Kopf halten (trifft den langen Trizepskopf optimal).',
      'Sauber strecken und kontrolliert in die tiefe Dehnung zurückgehen.',
    ],
    common_mistakes: [
      'Ellenbogen klappen weit nach außen weg.',
    ],
    keywords: ['trizeps über kopf', 'french press', 'skullcrusher', 'overhead', 'trizeps', 'arme', 'kabelzug'],
    default_rest_seconds: 60,
    default_reps_min: 10,
    default_reps_max: 15,
    default_duration_seconds: null,
  },
  {
    key: 'builtin:triceps_machine',
    builtinId: 'triceps_machine',
    name: 'Trizeps-Maschine / Dip-Presse (sitzend)',
    muscle_group: 'arms',
    secondary_muscles: ['chest'],
    equipment: 'machine',
    location: 'gym',
    tracking_type: 'weight_reps',
    default_met: 4.2,
    illustration_key: 'arms_triceps',
    cues: [
      'Rücken fest ans Polster, Schultern tief halten.',
      'Griffe sauber nach unten drücken, kurz anspannen, kontrolliert hochführen.',
    ],
    common_mistakes: [
      'Schultern wandern nach oben zu den Ohren.',
    ],
    keywords: ['trizepsmaschine', 'dip presse', 'dip maschine', 'trizeps', 'arme', 'maschine'],
    default_rest_seconds: 60,
    default_reps_min: 10,
    default_reps_max: 14,
    default_duration_seconds: null,
  },
  {
    key: 'builtin:hanging_leg_raise',
    builtinId: 'hanging_leg_raise',
    name: 'Beinheben (hängend / Captain’s Chair)',
    muscle_group: 'core',
    secondary_muscles: [],
    equipment: 'bodyweight',
    location: 'gym',
    tracking_type: 'bodyweight_reps',
    default_met: 4.5,
    illustration_key: 'core_crunch',
    cues: [
      'Nicht nur die Beine hochschwingen, sondern am oberen Punkt das Becken bewusst einrollen.',
      'Langsam absenken ohne ins Pendeln zu geraten.',
    ],
    common_mistakes: [
      'Beine mit Schwung hochwerfen (trainiert sonst fast nur den Hüftbeuger).',
    ],
    keywords: ['beinheben', 'leg raise', 'captains chair', 'hängend', 'bauch', 'abs', 'core'],
    default_rest_seconds: 60,
    default_reps_min: 10,
    default_reps_max: 15,
    default_duration_seconds: null,
  },
  {
    key: 'builtin:ab_machine',
    builtinId: 'ab_machine',
    name: 'Bauchmaschine (sitzend)',
    muscle_group: 'core',
    secondary_muscles: [],
    equipment: 'machine',
    location: 'gym',
    tracking_type: 'weight_reps',
    default_met: 4.0,
    illustration_key: 'core_crunch',
    cues: [
      'Beim Einrollen bewusst ausatmen und Rippen Richtung Becken ziehen.',
      'Kontrolliert aufrichten, Spannung auf dem Bauch halten.',
    ],
    common_mistakes: [
      'Aus den Armen ziehen statt den Bauch einzurollen.',
    ],
    keywords: ['bauchmaschine', 'ab crunch', 'bauchpresse', 'bauch', 'abs', 'core', 'maschine'],
    default_rest_seconds: 60,
    default_reps_min: 12,
    default_reps_max: 18,
    default_duration_seconds: null,
  },
  {
    key: 'builtin:stairmaster',
    builtinId: 'stairmaster',
    name: 'StairMaster / Treppensteiger',
    muscle_group: 'cardio',
    secondary_muscles: ['legs'],
    equipment: 'cardio_machine',
    location: 'gym',
    tracking_type: 'duration',
    default_met: 8.0,
    illustration_key: 'cardio_run',
    cues: [
      'Aufrecht steigen, Hände höchstens ganz locker zur Balance auflegen – nicht abstützen!',
      'Gleichmäßige Stufe wählen, die du sauber durchhältst.',
    ],
    common_mistakes: [
      'Mit dem ganzen Oberkörpergewicht auf die Griffe lehnen.',
    ],
    keywords: ['stairmaster', 'treppensteiger', 'treppe', 'cardio', 'beine', 'ausdauer'],
    default_rest_seconds: 60,
    default_reps_min: null,
    default_reps_max: null,
    default_duration_seconds: 900,
  },
];

const SEARCH_STOP_WORDS = new Set([
  'im',
  'in',
  'mit',
  'an',
  'am',
  'auf',
  'der',
  'die',
  'das',
  'den',
  'dem',
  'ein',
  'eine',
  'einer',
  'einem',
  'einen',
  'und',
  'oder',
  'fuer',
  'für',
  'von',
  'zu',
  'zum',
  'zur',
  'beim',
  'bei',
  'ueber',
  'über',
]);

const SEARCH_SYNONYM_GROUPS: string[][] = [
  ['klimmzug', 'klimmzuege', 'pullup', 'pullups', 'chinup', 'chinups', 'gravitron'],
  ['hammergriff', 'neutralgriff', 'parallelgriff', 'neutral', 'eng'],
  ['unterstuetzung', 'unterstuetzt', 'assisted', 'hilfe', 'hilfsgewicht'],
  ['maschine', 'geraet', 'station'],
  ['kurzhantel', 'kurzhanteln', 'kh', 'dumbbell'],
  ['langhantel', 'lh', 'barbell', 'stange'],
  ['kabelzug', 'kabel', 'seilzug', 'seil', 'cable'],
  ['bauch', 'abs', 'core', 'rumpf', 'crunch'],
  ['po', 'gesaess', 'glutes', 'booty', 'huefte'],
  ['wade', 'waden', 'calves', 'calf'],
  ['bein', 'beine', 'quadrizeps', 'oberschenkel', 'legs'],
  ['ruecken', 'lat', 'latissimus', 'back'],
  ['brust', 'chest', 'pec', 'bankdruecken'],
  ['schulter', 'schultern', 'delts', 'shoulder'],
  ['bizeps', 'biceps', 'curl', 'curls'],
  ['trizeps', 'triceps', 'dips', 'dip'],
];

function normalizeSearchText(text: string): string {
  return text
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[()/,.:;!?'"’`-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function expandSearchToken(token: string): string[] {
  const variants = new Set<string>([token]);
  // Einfache deutsche Plural-/Endungs-Normalisierung (z. B. klimmzuege -> klimmzug, maschinen -> maschine)
  if (token.endsWith('en') && token.length > 4) variants.add(token.slice(0, -2));
  if (token.endsWith('e') && token.length > 4) variants.add(token.slice(0, -1));
  if (token.endsWith('s') && token.length > 4) variants.add(token.slice(0, -1));

  for (const group of SEARCH_SYNONYM_GROUPS) {
    if (group.some((term) => term === token || term.startsWith(token) || token.startsWith(term))) {
      for (const term of group) {
        variants.add(term);
      }
    }
  }
  return Array.from(variants);
}

/**
 * Fehlertolerante deutsche Wort-für-Wort-Suche für den Übungskatalog.
 * Findet auch komplexe Eingaben wie „Klimmzug im Hammergriff mit Unterstützung an einer Maschine“.
 */
export function searchExerciseCatalog(
  catalog: ExerciseCatalogItem[],
  query: string,
): ExerciseCatalogItem[] {
  const normQuery = normalizeSearchText(query);
  if (!normQuery) return catalog;

  const rawTokens = normQuery
    .split(' ')
    .filter((t) => t.length >= 2 && !SEARCH_STOP_WORDS.has(t));
  const tokens = rawTokens.length > 0 ? rawTokens : [normQuery];

  const scored: Array<{ item: ExerciseCatalogItem; score: number }> = [];

  for (const item of catalog) {
    const normName = normalizeSearchText(item.name);
    const normHaystack = normalizeSearchText(
      [
        item.name,
        ...item.keywords,
        MUSCLE_GROUP_META[item.muscle_group].label,
        EQUIPMENT_META[item.equipment].label,
        item.notes ?? '',
      ].join(' '),
    );

    let score = 0;
    if (normName.includes(normQuery)) {
      score += 100;
    }

    let matchedTokens = 0;
    for (const token of tokens) {
      if (normName.includes(token)) {
        score += 24;
        matchedTokens += 1;
        continue;
      }
      if (normHaystack.includes(token)) {
        score += 16;
        matchedTokens += 1;
        continue;
      }
      const expanded = expandSearchToken(token);
      if (expanded.some((v) => v.length >= 3 && normHaystack.includes(v))) {
        score += 10;
        matchedTokens += 1;
      }
    }

    if (matchedTokens > 0) {
      // Bonus wenn mehrere Suchwörter zusammen passen (z. B. Klimmzug + Hammergriff + Unterstützung)
      const ratio = matchedTokens / tokens.length;
      score += Math.round(ratio * 30);
      scored.push({ item, score });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name, 'de'))
    .map((entry) => entry.item);
}

/**
 * Erkennt aus einem frei eingetippten Übungsnamen automatisch Muskelgruppe,
 * Ausrüstung, Ort, Illustration und Tracking-Typ – für 1-Klick-Eigene-Übungen.
 */
export function inferExerciseMetadataFromName(
  rawName: string,
  fallbackLocation: TrainingLocation = 'gym',
): {
  muscle_group: MuscleGroup;
  equipment: EquipmentType;
  location: TrainingLocation;
  tracking_type: 'weight_reps' | 'bodyweight_reps' | 'duration' | 'distance_duration';
  illustration_key: BuiltinExerciseDefinition['illustration_key'];
  default_met: number;
} {
  const n = normalizeSearchText(rawName);

  // Muskelgruppe schätzen
  let muscle_group: MuscleGroup = 'full_body';
  if (/brust|bankdr|chest|butterfly|pec|fly|liegestuetz/.test(n)) {
    muscle_group = 'chest';
  } else if (/klimmzug|klimmzueg|pullup|chinup|latzug|lat|ruder|row|ruecken|ueberzueg|kreuzheben|deadlift|hyperext/.test(n)) {
    muscle_group = 'back';
  } else if (/bein|squat|kniebeug|wade|calf|hip thrust|gesaess|po|abdukt|addukt|ausfall|lunge|rdl/.test(n)) {
    muscle_group = 'legs';
  } else if (/schulter|seitheb|frontheb|overhead|shrug|nacken|rear delt|reverse/.test(n)) {
    muscle_group = 'shoulders';
  } else if (/bizeps|trizeps|curl|dip|french press|hammer|arm/.test(n)) {
    muscle_group = 'arms';
  } else if (/bauch|plank|crunch|abs|core|beinheben|pallof|rumpf/.test(n)) {
    muscle_group = 'core';
  } else if (/lauf|jog|rad|ergometer|crosstrainer|stair|treppe|cardio|schwimm/.test(n)) {
    muscle_group = 'cardio';
  } else if (/dehn|stretch|mobil|warmup|aufwaerm|yoga/.test(n)) {
    muscle_group = 'mobility';
  }

  // Equipment schätzen
  let equipment: EquipmentType = fallbackLocation === 'home' ? 'bodyweight' : 'machine';
  if (/maschine|geraet|unterstuetz|assisted|multipresse|smith|hack|pec deck/.test(n)) {
    equipment = 'machine';
  } else if (/kabel|seilzug|seil|turm|cable|latzug/.test(n)) {
    equipment = 'cable';
  } else if (/kurzhantel|\bkh\b|dumbbell/.test(n)) {
    equipment = 'dumbbell';
  } else if (/langhantel|\blh\b|barbell|\bsz\b/.test(n)) {
    equipment = 'barbell';
  } else if (/band|theraband|gummi/.test(n)) {
    equipment = 'bands';
  } else if (/kettlebell/.test(n)) {
    equipment = 'kettlebell';
  } else if (/laufband|ergometer|crosstrainer|stair|treppensteiger|rudergeraet/.test(n)) {
    equipment = 'cardio_machine';
  } else if (/liegestuetz|plank|bodyweight|koerpergewicht|frei|haengend/.test(n)) {
    equipment = 'bodyweight';
  }

  const location: TrainingLocation =
    equipment === 'machine' || equipment === 'cable' || equipment === 'barbell' || equipment === 'cardio_machine'
      ? 'gym'
      : equipment === 'bands'
        ? 'home'
        : fallbackLocation;

  const tracking_type =
    muscle_group === 'cardio'
      ? 'distance_duration'
      : muscle_group === 'mobility' || /plank|halten|stuetz/.test(n)
        ? 'duration'
        : equipment === 'bodyweight' && !/unterstuetz|maschine/.test(n)
          ? 'bodyweight_reps'
          : 'weight_reps';

  const illustrationMap: Record<MuscleGroup, BuiltinExerciseDefinition['illustration_key']> = {
    chest: /butterfly|fly/.test(n) ? 'chest_fly' : 'chest_press',
    back: /klimmzug|pullup|latzug|ueberz/.test(n) ? 'back_pull' : 'back_row',
    legs: /rdl|kreuzheben|hip|hinge/.test(n)
      ? 'legs_hinge'
      : /wade|beuger|strecker|abdukt|addukt/.test(n)
        ? 'legs_extension'
        : 'legs_squat',
    shoulders: /heb|reverse|shrug|fly/.test(n) ? 'shoulders_raise' : 'shoulders_press',
    arms: /trizeps|dip|french/.test(n) ? 'arms_triceps' : 'arms_curl',
    core: /plank/.test(n) ? 'core_plank' : 'core_crunch',
    cardio: /rad|ergometer|bike/.test(n) ? 'cardio_bike' : 'cardio_run',
    full_body: 'full_body',
    mobility: 'mobility_stretch',
  };

  return {
    muscle_group,
    equipment,
    location,
    tracking_type,
    illustration_key: illustrationMap[muscle_group],
    default_met: muscle_group === 'cardio' ? 7.0 : muscle_group === 'mobility' ? 2.8 : 5.0,
  };
}

/**
 * Führt integrierte Basis-Übungen und Nutzer-Übungen/Overrides aus Supabase
 * zu einem einheitlichen Katalog zusammen.
 */
export function buildExerciseCatalog(
  userRecords: TrainingExerciseRecord[],
): ExerciseCatalogItem[] {
  const overrideByBuiltinKey = new Map<string, TrainingExerciseRecord>();
  const customOnly: TrainingExerciseRecord[] = [];

  for (const rec of userRecords) {
    if (rec.builtin_key) {
      overrideByBuiltinKey.set(rec.builtin_key, rec);
    } else {
      customOnly.push(rec);
    }
  }

  const mergedBuiltins: ExerciseCatalogItem[] = BUILTIN_EXERCISES.map((b) => {
    const override = overrideByBuiltinKey.get(b.key) ?? overrideByBuiltinKey.get(b.builtinId);
    return {
      key: b.key,
      isBuiltin: true,
      recordId: override?.id ?? null,
      builtinKey: b.key,
      name: override?.name || b.name,
      muscle_group: override?.muscle_group ?? b.muscle_group,
      secondary_muscles:
        override && override.secondary_muscles.length > 0
          ? override.secondary_muscles
          : b.secondary_muscles,
      equipment: override?.equipment ?? b.equipment,
      location: override?.location ?? b.location,
      tracking_type: override?.tracking_type ?? b.tracking_type,
      default_met: override?.default_met ?? b.default_met,
      cues: override && override.cues.length > 0 ? override.cues : b.cues,
      common_mistakes:
        override && override.common_mistakes.length > 0
          ? override.common_mistakes
          : b.common_mistakes,
      video_url: override?.video_url ?? null,
      video_creator: override?.video_creator ?? null,
      video_start_seconds: override?.video_start_seconds ?? 0,
      illustration_key: override?.illustration_key ?? b.illustration_key,
      notes: override?.notes ?? null,
      keywords: b.keywords,
      default_rest_seconds: b.default_rest_seconds,
      default_reps_min: b.default_reps_min,
      default_reps_max: b.default_reps_max,
      default_duration_seconds: b.default_duration_seconds,
    };
  });

  const customItems: ExerciseCatalogItem[] = customOnly.map((rec) => ({
    key: `custom:${rec.id}`,
    isBuiltin: false,
    recordId: rec.id,
    builtinKey: null,
    name: rec.name,
    muscle_group: rec.muscle_group,
    secondary_muscles: rec.secondary_muscles,
    equipment: rec.equipment,
    location: rec.location,
    tracking_type: rec.tracking_type,
    default_met: rec.default_met,
    cues: rec.cues,
    common_mistakes: rec.common_mistakes,
    video_url: rec.video_url,
    video_creator: rec.video_creator,
    video_start_seconds: rec.video_start_seconds,
    illustration_key: rec.illustration_key,
    notes: rec.notes,
    keywords: [rec.name.toLowerCase()],
    default_rest_seconds: 90,
    default_reps_min: rec.tracking_type === 'duration' || rec.tracking_type === 'distance_duration' ? null : 8,
    default_reps_max: rec.tracking_type === 'duration' || rec.tracking_type === 'distance_duration' ? null : 12,
    default_duration_seconds: rec.tracking_type === 'duration' ? 45 : null,
  }));

  return [...customItems, ...mergedBuiltins];
}

export function isExerciseCompatibleWithContext(
  exercise: Pick<ExerciseCatalogItem, 'location' | 'equipment'>,
  location: TrainingLocation,
  availableEquipment: EquipmentType[],
): boolean {
  const locationOk =
    location === 'both' || exercise.location === 'both' || exercise.location === location;
  if (!locationOk) return false;
  if (availableEquipment.length === 0) return true;
  return availableEquipment.includes(exercise.equipment);
}

/**
 * Findet passende Ersatzübungen derselben Muskelgruppe (z. B. wenn im Gym ein Gerät besetzt ist
 * oder man spontan ins Home-Workout wechselt).
 */
export function findAlternativeExercises(
  currentExerciseKey: string,
  muscleGroup: MuscleGroup,
  catalog: ExerciseCatalogItem[],
  location: TrainingLocation,
  availableEquipment: EquipmentType[],
): ExerciseCatalogItem[] {
  return catalog
    .filter(
      (item) =>
        item.key !== currentExerciseKey &&
        item.muscle_group === muscleGroup &&
        isExerciseCompatibleWithContext(item, location, availableEquipment),
    )
    .sort((a, b) => {
      // Eigene Videos leicht bevorzugen
      const aHasVideo = a.video_url ? 1 : 0;
      const bHasVideo = b.video_url ? 1 : 0;
      if (bHasVideo !== aHasVideo) return bHasVideo - aHasVideo;
      return a.name.localeCompare(b.name, 'de');
    });
}

/**
 * Kuratierte Starter-Trainingspläne (1-Klick-Start für Gym & Home).
 */
export function buildStarterTrainingPlans(): NewTrainingPlan[] {
  return [
    {
      title: 'Gym Ganzkörper (Basis)',
      description:
        'Effizienter 50-Minuten-Plan an Geräten & Kabelzug – ideal für 2–3× pro Woche im Fitnessstudio.',
      location: 'gym',
      available_equipment: ['machine', 'cable', 'dumbbell', 'bodyweight'],
      focus_tag: 'Ganzkörper',
      scheduled_weekdays: [1, 3, 5],
      estimated_duration_minutes: 50,
      default_met: 5.0,
      playlist_id: null,
      external_music_url: null,
      is_archived: false,
      sort_order: 0,
      exercises: [
        {
          exercise_key: 'builtin:leg_press',
          exercise_name: 'Beinpresse (45° / sitzend)',
          muscle_group: 'legs',
          equipment: 'machine',
          tracking_type: 'weight_reps',
          sort_order: 0,
          target_sets: 3,
          target_reps_min: 8,
          target_reps_max: 12,
          target_duration_seconds: null,
          rest_seconds: 120,
          notes: 'Knie oben nie komplett durchdrücken',
        },
        {
          exercise_key: 'builtin:chest_press_machine',
          exercise_name: 'Brustpresse (Gerät)',
          muscle_group: 'chest',
          equipment: 'machine',
          tracking_type: 'weight_reps',
          sort_order: 1,
          target_sets: 3,
          target_reps_min: 8,
          target_reps_max: 12,
          target_duration_seconds: null,
          rest_seconds: 90,
          notes: 'Schulterblätter ins Polster drücken',
        },
        {
          exercise_key: 'builtin:lat_pulldown',
          exercise_name: 'Latzug (weit / mittel)',
          muscle_group: 'back',
          equipment: 'cable',
          tracking_type: 'weight_reps',
          sort_order: 2,
          target_sets: 3,
          target_reps_min: 8,
          target_reps_max: 12,
          target_duration_seconds: null,
          rest_seconds: 90,
          notes: 'Kontrolliert zur oberen Brust ziehen',
        },
        {
          exercise_key: 'builtin:seated_cable_row',
          exercise_name: 'Rudern am Kabelzug / Maschine',
          muscle_group: 'back',
          equipment: 'cable',
          tracking_type: 'weight_reps',
          sort_order: 3,
          target_sets: 3,
          target_reps_min: 10,
          target_reps_max: 12,
          target_duration_seconds: null,
          rest_seconds: 90,
          notes: null,
        },
        {
          exercise_key: 'builtin:shoulder_press',
          exercise_name: 'Schulterdrücken (Kurzhantel / Maschine)',
          muscle_group: 'shoulders',
          equipment: 'dumbbell',
          tracking_type: 'weight_reps',
          sort_order: 4,
          target_sets: 3,
          target_reps_min: 8,
          target_reps_max: 12,
          target_duration_seconds: null,
          rest_seconds: 90,
          notes: null,
        },
        {
          exercise_key: 'builtin:plank',
          exercise_name: 'Plank (Unterarmstütz)',
          muscle_group: 'core',
          equipment: 'bodyweight',
          tracking_type: 'duration',
          sort_order: 5,
          target_sets: 2,
          target_reps_min: null,
          target_reps_max: null,
          target_duration_seconds: 45,
          rest_seconds: 45,
          notes: 'Bauch & Gesäß fest anspannen',
        },
      ],
    },
    {
      title: 'Gym Push (Brust · Schulter · Trizeps)',
      description: 'Fokus auf Druckübungen für Brust, Schultern und Trizeps im Fitnessstudio.',
      location: 'gym',
      available_equipment: ['machine', 'barbell', 'dumbbell', 'cable'],
      focus_tag: 'Push',
      scheduled_weekdays: [1, 4],
      estimated_duration_minutes: 55,
      default_met: 5.2,
      playlist_id: null,
      external_music_url: null,
      is_archived: false,
      sort_order: 1,
      exercises: [
        {
          exercise_key: 'builtin:bench_press_barbell',
          exercise_name: 'Bankdrücken (Langhantel)',
          muscle_group: 'chest',
          equipment: 'barbell',
          tracking_type: 'weight_reps',
          sort_order: 0,
          target_sets: 3,
          target_reps_min: 6,
          target_reps_max: 10,
          target_duration_seconds: null,
          rest_seconds: 120,
          notes: null,
        },
        {
          exercise_key: 'builtin:incline_db_press',
          exercise_name: 'Schrägbankdrücken (Kurzhanteln)',
          muscle_group: 'chest',
          equipment: 'dumbbell',
          tracking_type: 'weight_reps',
          sort_order: 1,
          target_sets: 3,
          target_reps_min: 8,
          target_reps_max: 12,
          target_duration_seconds: null,
          rest_seconds: 90,
          notes: null,
        },
        {
          exercise_key: 'builtin:cable_fly',
          exercise_name: 'Butterfly / Kabelzug-Flys',
          muscle_group: 'chest',
          equipment: 'cable',
          tracking_type: 'weight_reps',
          sort_order: 2,
          target_sets: 3,
          target_reps_min: 10,
          target_reps_max: 15,
          target_duration_seconds: null,
          rest_seconds: 60,
          notes: null,
        },
        {
          exercise_key: 'builtin:lateral_raise',
          exercise_name: 'Seitheben (Kurzhantel / Kabelzug)',
          muscle_group: 'shoulders',
          equipment: 'dumbbell',
          tracking_type: 'weight_reps',
          sort_order: 3,
          target_sets: 3,
          target_reps_min: 12,
          target_reps_max: 16,
          target_duration_seconds: null,
          rest_seconds: 60,
          notes: null,
        },
        {
          exercise_key: 'builtin:triceps_pushdown',
          exercise_name: 'Trizepsdrücken am Kabelzug',
          muscle_group: 'arms',
          equipment: 'cable',
          tracking_type: 'weight_reps',
          sort_order: 4,
          target_sets: 3,
          target_reps_min: 10,
          target_reps_max: 15,
          target_duration_seconds: null,
          rest_seconds: 60,
          notes: null,
        },
      ],
    },
    {
      title: 'Home-Workout (Ohne Geräte / Kurzhanteln)',
      description: 'Kompakter 30-Minuten-Plan für Tage, an denen du nicht ins Gym gehst.',
      location: 'home',
      available_equipment: ['bodyweight', 'dumbbell', 'bands'],
      focus_tag: 'Home',
      scheduled_weekdays: [6],
      estimated_duration_minutes: 30,
      default_met: 5.5,
      playlist_id: null,
      external_music_url: null,
      is_archived: false,
      sort_order: 2,
      exercises: [
        {
          exercise_key: 'builtin:goblet_squat',
          exercise_name: 'Goblet Squat / Kniebeugen (Kurzhantel oder Bodyweight)',
          muscle_group: 'legs',
          equipment: 'bodyweight',
          tracking_type: 'weight_reps',
          sort_order: 0,
          target_sets: 3,
          target_reps_min: 12,
          target_reps_max: 15,
          target_duration_seconds: null,
          rest_seconds: 75,
          notes: null,
        },
        {
          exercise_key: 'builtin:pushups',
          exercise_name: 'Liegestütze',
          muscle_group: 'chest',
          equipment: 'bodyweight',
          tracking_type: 'bodyweight_reps',
          sort_order: 1,
          target_sets: 3,
          target_reps_min: 8,
          target_reps_max: 15,
          target_duration_seconds: null,
          rest_seconds: 60,
          notes: null,
        },
        {
          exercise_key: 'builtin:band_row',
          exercise_name: 'Rudern mit Widerstandsband',
          muscle_group: 'back',
          equipment: 'bands',
          tracking_type: 'bodyweight_reps',
          sort_order: 2,
          target_sets: 3,
          target_reps_min: 12,
          target_reps_max: 18,
          target_duration_seconds: null,
          rest_seconds: 60,
          notes: null,
        },
        {
          exercise_key: 'builtin:lunges',
          exercise_name: 'Ausfallschritte / Bulgarian Split Squats',
          muscle_group: 'legs',
          equipment: 'dumbbell',
          tracking_type: 'weight_reps',
          sort_order: 3,
          target_sets: 2,
          target_reps_min: 10,
          target_reps_max: 12,
          target_duration_seconds: null,
          rest_seconds: 75,
          notes: 'Pro Bein',
        },
        {
          exercise_key: 'builtin:plank',
          exercise_name: 'Plank (Unterarmstütz)',
          muscle_group: 'core',
          equipment: 'bodyweight',
          tracking_type: 'duration',
          sort_order: 4,
          target_sets: 3,
          target_reps_min: null,
          target_reps_max: null,
          target_duration_seconds: 45,
          rest_seconds: 45,
          notes: null,
        },
      ],
    },
  ];
}
