import React, { startTransition, useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import Card, { CardContent, CardHeader, CardTitle } from './ui/Card';
import Button from './ui/Button';
import { 
  ArrowLeft, 
  Edit3, 
  Save, 
  X, 
  Clock, 
  Dumbbell, 
  Sunrise, 
  Sun, 
  Sunset,
  Plus,
  Trash2,
  Search,
  Copy,
  CheckSquare,
  Square,
  GripVertical,
  Wand2
} from 'lucide-react';
import { BankCardGif, mediaForExercise } from './sport/BankLinkedMedia';
import AnatomyExerciseCardPreview from './anatomy/AnatomyExerciseCardPreview';
import { getExerciseDatabaseKey } from '../utils/exerciseHeroContent';
import { typography } from '../styles/typography';
import {
  PROGRAM_CATEGORIES,
  CARDIO_KINDS,
  RUNNING_SUBTYPES,
  JUMP_ROPE_MODES,
  MUSCU_PATTERNS,
  getCategoryLabel,
  createDefaultExercise,
  normalizeExerciseMeta,
  resolveProgramExerciseCategory,
  resolveCardioKindForExercise,
  enrichProgramScheduleCategories
} from '../utils/programExerciseTypes';
import {
  hasLegacyInlineCircuits,
  migrateLegacyInlineCircuitsForProgram,
  repairOrphanCircuitReferences,
  listOrphanCircuitIds,
  isLegacyCircuitSlotExercise,
  isLegacyCircuitHeaderExercise
} from '../utils/circuits/legacyCircuitProgramSync';
import { purgeSoftRemovedExercisesFromProgram } from '../utils/programPersistenceUtils';
import ApeProgramProposalsPanel from './program/ApeProgramProposalsPanel.jsx';
import { useTranslation } from '../utils/translations';
import { useLanguage } from '../context/LanguageContext';
import { LANGUAGES } from '../utils/translations/constants';
import { exerciseDatabase } from '../data/exerciseDatabase';
import { getExerciseProgramNotes, resolveProgramExerciseNotes } from '../utils/exerciseHeroContent';
import StretchSlotsEditor from './program/StretchSlotsEditor';
import ProgramPrescriptionPickers from './program/ProgramPrescriptionPickers';
import {
  PRESCRIPTION_MINUTE_OPTIONS,
  PRESCRIPTION_SET_OPTIONS,
  PRESCRIPTION_TIME_OPTIONS,
  buildSeriesFromEditorPrescription,
  defaultEditorPrescriptionForExercise,
  editorPrescriptionToMeta
} from '../utils/prescriptionPickerUtils';
import PlyometricBlock from './program/PlyometricBlock';
import RunningDrillsBlock from './program/RunningDrillsBlock';
import ExerciseBankNameAutocomplete from './program/ExerciseBankNameAutocomplete';
import { buildExerciseBankRows, filterExerciseBankRows } from '../utils/exerciseBankSearch';
import CircuitEditor from './circuits/CircuitEditor';
import { useWorkout } from '../context/WorkoutContext';
import { Layers, Repeat } from 'lucide-react';
import { getCircuitIdsForDay } from '../utils/circuits/circuitDefinitionUtils';
import { WEEK_DAYS, normalizeProgramRestConfig } from '../utils/restDayUtils';
import { todayExerciseVisualGroup, todayFocusTags } from './tabs/TodayTab/utils/todayExerciseVisualGroup';
import {
  clearAllWeekBExercises,
  clearWeekBExercisesForDay,
  removeWeekBFromProgram,
  removeWeekBVariantForDay
} from '../utils/programWeekBUtils';
import {
  isFractionneBankKey,
  intervalPresetFromBankKey,
  normalizeIntervalConfig,
  buildIntervalSeriesLabel
} from '../utils/intervalTrainingUtils';
import { workoutProgram } from '../data/workoutProgram';
import {
  getPrescriptionDisplayParts,
  isCycle31Program,
  normalizeProgramSchedulePrescriptions,
  normalizeExercisePrescription
} from '../utils/programPrescriptionNormalizer';
import {
  resolveEtirementsForDay,
  copyEtirementsToProgramSchedule,
  normalizeStretchSlots,
  countStretchItems
} from '../utils/stretchUtils';
import {
  PROGRAM_EXERCISE_SLOTS,
  appendDuplicateExercisesToDay,
  buildDuplicateItemsFromSelection,
  buildSingleDuplicateItem,
  deleteSelectedExercisesFromDay,
  dropSlotFromSelection,
  exerciseSelectionKey,
  isExerciseSelected,
  normalizeSelectedKeys,
  removeExerciseFromSelection,
  selectionTouchesEditing,
  toggleExerciseSelectionKeys
} from '../utils/programExerciseSelection';

const PROGRAM_WEEK_DAYS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
const REPS_SCOPES = {
  TOTAL: 'total',
  PER_HAND: 'per_hand',
  PER_SIDE: 'per_side'
};
const PICKER_TARGET_VARIANTS = {
  MAIN: 'main',
  SALLE: 'salle',
  ALL: 'all'
};
const PICKER_TARGET_WEEKS = {
  A: 'semaineA',
  B: 'semaineB',
  ALL: 'all'
};

/** Identifiant DOM stable pour défiler jusqu'à un exo (piste principale ou variante salle). */
const getProgramExerciseAnchorId = (dayKey, variantKey, exerciseId) => {
  const slot = variantKey == null ? 'main' : variantKey;
  return `program-exercise-${dayKey}-${slot}-${exerciseId}`;
};

function stretchSelectionKey(moment, id) {
  return `stretch:${moment}:${id}`;
}

function circuitSelectionKey(id) {
  return `circuit:${id}`;
}

function splitDaySelectionKeys(keys) {
  const exercise = [];
  const stretch = [];
  const circuit = [];
  normalizeSelectedKeys(keys).forEach((key) => {
    if (key.startsWith('stretch:')) stretch.push(key);
    else if (key.startsWith('circuit:')) circuit.push(key);
    else exercise.push(key);
  });
  return { exercise, stretch, circuit };
}

function PickerExerciseThumb({ databaseKey, name, prominent = false }) {
  const media = useMemo(() => (databaseKey ? mediaForExercise({ databaseKey }) : null), [databaseKey]);
  const hasGif = Boolean(media?.card?.sourcePath);
  return (
    <div className={`picker-ex-thumb ${prominent ? 'is-chosen' : ''} ${hasGif ? '' : 'is-anatomy'}`}>
      {hasGif ? (
        <BankCardGif media={media} />
      ) : (
        <AnatomyExerciseCardPreview
          exercise={{ name, databaseKey }}
          previewLayout="gridFill"
        />
      )}
    </div>
  );
}

function ProgramExerciseSelectCheckbox({ checked, onChange, label }) {
  return (
    <label
      className="inline-flex items-center shrink-0"
      title="Sélectionner"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="sr-only peer"
        aria-label={label ? `Sélectionner ${label}` : 'Sélectionner'}
      />
      <span className="inline-flex items-center justify-center rounded border border-[#0F4C5C]/50 p-1 text-slate-400 peer-checked:text-teal-200 peer-checked:border-teal-500/60">
        {checked ? <CheckSquare size={14} /> : <Square size={14} />}
      </span>
    </label>
  );
}
const PROGRAM_DAY_SHORT = {
  lundi: 'LUN',
  mardi: 'MAR',
  mercredi: 'MER',
  jeudi: 'JEU',
  vendredi: 'VEN',
  samedi: 'SAM',
  dimanche: 'DIM'
};

function categoryChipClass(cat) {
  if (cat === 'street_workout') return 'prog-chip street';
  if (cat === 'muscu') return 'prog-chip muscu';
  if (cat === 'cardio') return 'prog-chip cardio';
  if (cat === 'core') return 'prog-chip core';
  return 'prog-chip';
}

function intensityLevel(raw) {
  const v = String(raw || '').toLowerCase();
  if (v.includes('heavy') || v.includes('élev') || v.includes('eleve') || v === 'high') return 'heavy';
  if (v.includes('light') || v.includes('lég') || v.includes('leg')) return 'light';
  return 'moderate';
}

function compactSetsReps(exercise) {
  const { setsLabel, repsLabel } = getPrescriptionDisplayParts(exercise);
  if (setsLabel && repsLabel) return `${setsLabel}×${repsLabel}`;
  return String(exercise?.series || '').trim();
}

const PROGRAM_DAY_LABELS = {
  lundi: 'Lundi',
  mardi: 'Mardi',
  mercredi: 'Mercredi',
  jeudi: 'Jeudi',
  vendredi: 'Vendredi',
  samedi: 'Samedi',
  dimanche: 'Dimanche'
};

const REST_DAY_LABELS = {
  lundi: 'Lundi',
  mardi: 'Mardi',
  mercredi: 'Mercredi',
  jeudi: 'Jeudi',
  vendredi: 'Vendredi',
  samedi: 'Samedi',
  dimanche: 'Dimanche'
};

const STRETCH_MOMENTS = ['matin', 'midi', 'soir'];

function PrescriptionDisplayGrid({ exercise }) {
  const { setsLabel, repsLabel } = getPrescriptionDisplayParts(exercise);
  const compact = compactSetsReps(exercise);
  return (
    <>
      <div data-prog-prescription={compact || ''} data-prog-series-raw={String(exercise?.series || '')}>
        <span className="text-slate-400">Séries:</span>
        <div className="font-medium" data-prog-sets>
          {setsLabel}
        </div>
      </div>
      <div>
        <span className="text-slate-400">Reps:</span>
        <div className="font-medium" data-prog-reps>
          {repsLabel}
        </div>
      </div>
    </>
  );
}

function isVisibleProgramExercise(ex) {
  return !isLegacyCircuitSlotExercise(ex) && !isLegacyCircuitHeaderExercise(ex);
}

function reorderVisibleExercisesInList(exercises, sourceVisibleIndex, destVisibleIndex) {
  if (!Array.isArray(exercises) || sourceVisibleIndex === destVisibleIndex) return exercises;
  const visible = exercises.filter(isVisibleProgramExercise);
  if (
    sourceVisibleIndex < 0 ||
    destVisibleIndex < 0 ||
    sourceVisibleIndex >= visible.length ||
    destVisibleIndex >= visible.length
  ) {
    return exercises;
  }
  const reorderedVisible = [...visible];
  const [moved] = reorderedVisible.splice(sourceVisibleIndex, 1);
  reorderedVisible.splice(destVisibleIndex, 0, moved);
  let visibleIdx = 0;
  return exercises.map((ex) => (isVisibleProgramExercise(ex) ? reorderedVisible[visibleIdx++] : ex));
}

function insertAtVisibleIndex(exercises, exercise, visibleIndex) {
  const list = Array.isArray(exercises) ? [...exercises] : [];
  const visibleCount = list.filter(isVisibleProgramExercise).length;
  const target =
    visibleIndex === 'end' || visibleIndex == null || Number(visibleIndex) >= visibleCount
      ? visibleCount
      : Math.max(0, Number(visibleIndex));
  let seen = 0;
  for (let i = 0; i < list.length; i += 1) {
    if (!isVisibleProgramExercise(list[i])) continue;
    if (seen === target) {
      list.splice(i, 0, exercise);
      return list;
    }
    seen += 1;
  }
  list.push(exercise);
  return list;
}

const ProgramExerciseGif = React.memo(function ProgramExerciseGif({ exercise }) {
  const media = useMemo(() => {
    const databaseKey = exercise?.databaseKey || getExerciseDatabaseKey(exercise);
    if (!databaseKey) return null;
    return mediaForExercise({ databaseKey });
  }, [exercise]);

  if (media?.card?.sourcePath) {
    return (
      <div className="prog-ex-gif">
        <BankCardGif media={media} />
      </div>
    );
  }

  return (
    <div className="prog-ex-gif is-anatomy">
      <AnatomyExerciseCardPreview exercise={exercise} previewLayout="gridFill" />
    </div>
  );
});

function reorderArrayByIndex(list, sourceIndex, destIndex) {
  if (!Array.isArray(list) || sourceIndex === destIndex) return list;
  if (sourceIndex < 0 || destIndex < 0 || sourceIndex >= list.length || destIndex >= list.length) {
    return list;
  }
  const next = [...list];
  const [moved] = next.splice(sourceIndex, 1);
  next.splice(destIndex, 0, moved);
  return next;
}

const ProgramDetailView = ({ program: programFromParent, onBack, onUpdateProgram }) => {
  const [liveProgram, setLiveProgram] = useState(programFromParent);
  const localEpochRef = useRef(0);

  useEffect(() => {
    if (!programFromParent) {
      setLiveProgram(programFromParent);
      return;
    }
    const incoming = programFromParent.uiEpoch;
    if (typeof incoming === 'number' && incoming < localEpochRef.current) return;
    setLiveProgram(programFromParent);
  }, [programFromParent]);

  const program = liveProgram;
  const programRef = useRef(program);
  programRef.current = program;

  const commitProgram = useCallback(
    (next) => {
      if (!next || typeof onUpdateProgram !== 'function') return;
      const uiEpoch = localEpochRef.current + 1;
      localEpochRef.current = uiEpoch;
      const stamped = {
        ...next,
        uiEpoch,
        updatedAt: new Date().toISOString()
      };
      programRef.current = stamped;
      setLiveProgram(stamped);
      startTransition(() => {
        onUpdateProgram(stamped);
      });
    },
    [onUpdateProgram]
  );

  const normalizedProgram = useMemo(() => normalizeProgramRestConfig(program), [program]);

  /** Variantes A/B : uniquement si demandées au quiz ou si le programme contient déjà des exos en variante. */
  const weekAlternationEnabled = useMemo(() => {
    if (normalizedProgram?.weekAlternation === 'ab_enabled') return true;
    if (normalizedProgram?.weekAlternation === 'none') return false;
    const sched = normalizedProgram?.schedule;
    if (!sched) return false;
    return PROGRAM_WEEK_DAYS.some((dayKey) => {
      const sv = sched[dayKey]?.salleVariants;
      if (!sv) return false;
      const countA = sv.semaineA?.exercises?.length || 0;
      const countB = sv.semaineB?.exercises?.length || 0;
      return countA + countB > 0;
    });
  }, [normalizedProgram]);

  /** Répare les programmes importés avant le format tableau (étirements vides en édition). */
  useEffect(() => {
    if (!normalizedProgram?.schedule || typeof onUpdateProgram !== 'function') return;
    if (normalizedProgram.availabilitySource === 'quiz') return;
    let patched = false;
    const schedule = { ...normalizedProgram.schedule };
    for (const dayKey of PROGRAM_WEEK_DAYS) {
      const day = schedule[dayKey];
      if (!day) continue;
      const currentCount = countStretchItems(normalizeStretchSlots(day.etirements, dayKey));
      if (currentCount > 0) continue;
      const fallback = workoutProgram[dayKey]?.etirements;
      if (!fallback) continue;
      const copied = copyEtirementsToProgramSchedule(fallback, dayKey);
      if (countStretchItems(normalizeStretchSlots(copied, dayKey)) === 0) continue;
      schedule[dayKey] = { ...day, etirements: copied };
      patched = true;
    }
    if (patched) {
      commitProgram({
        ...normalizedProgram,
        schedule,
        updatedAt: new Date().toISOString()
      });
    }
  }, [normalizedProgram?.id]);

  const [normalizeResult, setNormalizeResult] = useState(null);
  const cycle31Program = isCycle31Program(program);

  const handleNormalizePrescriptions = () => {
    const { program: next, stats } = normalizeProgramSchedulePrescriptions(programRef.current);
    commitProgram(next);
    setNormalizeResult(stats);
  };

  /** Édition exo : { dayKey, exerciseId, variantKey?: 'semaineA'|'semaineB' } */
  const [editingExercise, setEditingExercise] = useState(null);
  const [editingStretch, setEditingStretch] = useState(null);
  const [editedData, setEditedData] = useState({});
  /** Nom + description globaux du programme */
  const [editingProgramMeta, setEditingProgramMeta] = useState(false);
  const [programMetaDraft, setProgramMetaDraft] = useState({ name: '', description: '' });
  /** Édition titre / focus / durée affichés dans l'en-tête du jour */
  const [editingDayHeaderKey, setEditingDayHeaderKey] = useState(null);
  const [dayHeaderDraft, setDayHeaderDraft] = useState({ name: '', focus: '', duration: '' });
  const tProgram = useTranslation();
  const { language } = useLanguage();
  const [exerciseSearchQuery, setExerciseSearchQuery] = useState('');
  const [flashExerciseAnchorId, setFlashExerciseAnchorId] = useState(null);
  const [showExerciseBankPicker, setShowExerciseBankPicker] = useState(false);
  const [pickerContext, setPickerContext] = useState({ dayKey: null, variantKey: null });
  const [pickerQuery, setPickerQuery] = useState('');
  const [pickerSelectedKey, setPickerSelectedKey] = useState('');
  const [pickerVolumeMode, setPickerVolumeMode] = useState('reps');
  const [pickerRepsScope, setPickerRepsScope] = useState(REPS_SCOPES.TOTAL);
  const [pickerTargetVariant, setPickerTargetVariant] = useState(PICKER_TARGET_VARIANTS.MAIN);
  const [pickerTargetWeek, setPickerTargetWeek] = useState(PICKER_TARGET_WEEKS.A);
  const [pickerSets, setPickerSets] = useState('3');
  const [pickerReps, setPickerReps] = useState('10');
  const [pickerRepsPerHand, setPickerRepsPerHand] = useState('10');
  const [pickerRepsPerSide, setPickerRepsPerSide] = useState('10');
  const [pickerSeconds, setPickerSeconds] = useState('');
  const [pickerMinutes, setPickerMinutes] = useState('');
  const [pickerWeight, setPickerWeight] = useState('');
  const [pickerIntervalActiveMin, setPickerIntervalActiveMin] = useState('1');
  const [pickerIntervalRecoveryMin, setPickerIntervalRecoveryMin] = useState('1');
  const [pickerIntervalRounds, setPickerIntervalRounds] = useState('8');
  /** Index visible d'insertion, ou `end`. */
  const [pickerInsertAt, setPickerInsertAt] = useState('end');
  const exerciseDragRef = useRef(null);
  /** Sélection en lot : clés `main:id` / `semaineA:id` / `semaineB:id` (dupliquer ou supprimer). */
  const [selectedExerciseIdsByDay, setSelectedExerciseIdsByDay] = useState({});
  /** Modale duplication cross-jours */
  const [duplicateModal, setDuplicateModal] = useState({
    open: false,
    sourceDayKey: null,
    items: [],
    selectedItemIds: [],
    targetDayKeys: []
  });
  const [selectedDayKey, setSelectedDayKey] = useState('lundi');

  // Circuits (bibliothèque globale + édition / assignation)
  const {
    data: workoutData,
    saveCircuitDefinition,
    saveCircuitDefinitionsBatch,
    deleteCircuitDefinition,
    assignCircuitToProgramDay
  } = useWorkout();
  const circuitDefinitions = workoutData?.circuitDefinitions || {};
  const [circuitEditorState, setCircuitEditorState] = useState(null); // { dayKey, definition? }
  const openCircuitEditorForDay = useCallback((dayKey, definition = null) => {
    setCircuitEditorState({ dayKey, definition });
  }, []);
  const closeCircuitEditor = useCallback(() => setCircuitEditorState(null), []);
  const handleSaveCircuit = useCallback(async (definition) => {
    return saveCircuitDefinition(definition);
  }, [saveCircuitDefinition]);

  const programStructureSyncRef = useRef(null);

  /** Circuits inline → section Circuits ; réparation orphelins ; catégories street/cardio/muscu. */
  useEffect(() => {
    if (!normalizedProgram?.id || typeof onUpdateProgram !== 'function') return;

    const orphanCount = listOrphanCircuitIds(normalizedProgram, circuitDefinitions).length;
    const needsLegacyMigrate = hasLegacyInlineCircuits(normalizedProgram);
    const syncKey = `${normalizedProgram.id}:${Object.keys(circuitDefinitions).length}:${orphanCount}:${needsLegacyMigrate}`;
    if (programStructureSyncRef.current === syncKey) return;

    let cancelled = false;

    (async () => {
      let nextProgram = normalizedProgram;
      let defsMap = { ...circuitDefinitions };
      let programDirty = false;
      let defsDirty = false;

      const orphans = listOrphanCircuitIds(nextProgram, defsMap);
      if (orphans.length > 0) {
        const repaired = repairOrphanCircuitReferences(nextProgram, defsMap, workoutProgram);
        defsMap = repaired.circuitDefinitions;
        if (repaired.defsChanged) defsDirty = true;
      }

      if (hasLegacyInlineCircuits(nextProgram)) {
        const migrated = migrateLegacyInlineCircuitsForProgram(nextProgram, defsMap);
        if (migrated.changed) {
          nextProgram = migrated.program;
          programDirty = true;
        }
        if (migrated.defsChanged) {
          defsMap = migrated.circuitDefinitions;
          defsDirty = true;
        }
      }

      if (defsDirty) {
        const toSave = {};
        for (const [id, def] of Object.entries(defsMap)) {
          if (!circuitDefinitions[id] && def) toSave[id] = def;
        }
        if (Object.keys(toSave).length > 0) {
          await saveCircuitDefinitionsBatch(toSave);
        }
      }

      const enriched = enrichProgramScheduleCategories(nextProgram);
      if (enriched.changed) {
        nextProgram = enriched.program;
        programDirty = true;
      }

      if (cancelled) return;

      programStructureSyncRef.current = syncKey;
      if (programDirty) {
        commitProgram(nextProgram);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    normalizedProgram,
    normalizedProgram?.id,
    circuitDefinitions,
    onUpdateProgram,
    saveCircuitDefinitionsBatch
  ]);

  const handleAssignCircuit = useCallback(async (programId, dayName, circuitId) => {
    return assignCircuitToProgramDay(programId, dayName, circuitId, true);
  }, [assignCircuitToProgramDay]);
  const handleRemoveCircuitFromDay = useCallback((dayKey, circuitId) => {
    if (!program?.id) return;
    assignCircuitToProgramDay(program.id, dayKey, circuitId, false);
  }, [program?.id, assignCircuitToProgramDay]);
  const handleDeleteCircuitDefinition = useCallback(async (circuitId) => {
    if (!circuitId) return;
    if (!window.confirm('Supprimer définitivement ce circuit (toutes assignations comprises) ?')) return;
    await deleteCircuitDefinition(circuitId);
  }, [deleteCircuitDefinition]);

  const programSearchFallback = useMemo(() => {
    const en = language === LANGUAGES.EN;
    return {
      mainTrack: en ? 'Main session' : 'Séance principale',
      weekA: en ? 'Gym variant — week A' : 'Variante salle — semaine A',
      weekB: en ? 'Gym variant — week B' : 'Variante salle — semaine B',
      weekAWithName: (name) =>
        en ? `Gym variant — week A (${name})` : `Variante salle — semaine A (${name})`,
      weekBWithName: (name) =>
        en ? `Gym variant — week B (${name})` : `Variante salle — semaine B (${name})`,
      title: en ? 'Search an exercise' : 'Rechercher un exercice',
      placeholder: en ? 'e.g. pull-up, push-up, curl…' : 'Ex. : traction, pompe, curl…',
      hint:
        en
          ? 'Each row is one slot in your program (day and session type). Click a result to jump there.'
          : 'Chaque ligne = une place dans le programme (jour et type de séance). Cliquez pour y accéder.',
      noResults: en ? 'No exercise matches this search.' : 'Aucun exercice ne correspond à cette recherche.'
    };
  }, [language]);

  useEffect(() => {
    if (!program) return;
    setProgramMetaDraft({
      name: program.name ?? '',
      description: program.description ?? ''
    });
  }, [program?.id, program?.name, program?.description]);

  /** Purge une seule fois à l’ouverture du programme (évite boucle program → onUpdateProgram). */
  const purgedProgramIdRef = useRef(null);
  useEffect(() => {
    if (!program?.id || typeof onUpdateProgram !== 'function') return;
    if (purgedProgramIdRef.current === program.id) return;
    const purged = purgeSoftRemovedExercisesFromProgram(program);
    purgedProgramIdRef.current = program.id;
    if (purged !== program) {
      commitProgram(purged);
    }
  }, [program?.id, onUpdateProgram]);

  const allProgramExerciseOccurrences = useMemo(() => {
    const rows = [];
    if (!program?.schedule) return rows;
    PROGRAM_WEEK_DAYS.forEach((dayKey) => {
      const dayData = program.schedule[dayKey];
      if (!dayData) return;

      (dayData.exercises || []).forEach((exercise) => {
        rows.push({
          key: `${dayKey}-main-${exercise.id}`,
          dayKey,
          dayLabel: PROGRAM_DAY_LABELS[dayKey],
          variantKey: null,
          contextLine: tProgram('program.detailSearch.mainTrack', programSearchFallback.mainTrack),
          exercise
        });
      });

      const sv = dayData.salleVariants;
      if (sv?.semaineA?.exercises?.length) {
        sv.semaineA.exercises.forEach((exercise) => {
          const variantName = sv.semaineA.name?.trim();
          rows.push({
            key: `${dayKey}-semaineA-${exercise.id}`,
            dayKey,
            dayLabel: PROGRAM_DAY_LABELS[dayKey],
            variantKey: 'semaineA',
            contextLine: variantName
              ? tProgram(
                  'program.detailSearch.weekAWithName',
                  programSearchFallback.weekAWithName(variantName),
                  { name: variantName }
                )
              : tProgram('program.detailSearch.weekA', programSearchFallback.weekA),
            exercise
          });
        });
      }
      if (sv?.semaineB?.exercises?.length) {
        sv.semaineB.exercises.forEach((exercise) => {
          const variantName = sv.semaineB.name?.trim();
          rows.push({
            key: `${dayKey}-semaineB-${exercise.id}`,
            dayKey,
            dayLabel: PROGRAM_DAY_LABELS[dayKey],
            variantKey: 'semaineB',
            contextLine: variantName
              ? tProgram(
                  'program.detailSearch.weekBWithName',
                  programSearchFallback.weekBWithName(variantName),
                  { name: variantName }
                )
              : tProgram('program.detailSearch.weekB', programSearchFallback.weekB),
            exercise
          });
        });
      }
    });
    return rows;
  }, [program, tProgram, programSearchFallback]);

  const filteredExerciseOccurrences = useMemo(() => {
    const q = exerciseSearchQuery.trim().toLowerCase();
    if (!q) return [];
    return allProgramExerciseOccurrences.filter((row) => {
      const ex = row.exercise;
      const hay = [ex.name, ex.notes, ex.materiel, ex.series, ex.type]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [allProgramExerciseOccurrences, exerciseSearchQuery]);

  const exerciseBankRows = useMemo(() => buildExerciseBankRows(), []);

  const filteredExerciseBankRows = useMemo(
    () => filterExerciseBankRows(exerciseBankRows, pickerQuery),
    [exerciseBankRows, pickerQuery]
  );

  const scrollToProgramExercise = useCallback((row) => {
    const anchorId = getProgramExerciseAnchorId(row.dayKey, row.variantKey, row.exercise.id);
    setSelectedDayKey(row.dayKey);
    window.setTimeout(() => {
      const el = typeof document !== 'undefined' ? document.getElementById(anchorId) : null;
      if (!el) return;
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setFlashExerciseAnchorId(anchorId);
      window.setTimeout(() => {
        setFlashExerciseAnchorId((cur) => (cur === anchorId ? null : cur));
      }, 2200);
    }, 40);
  }, []);

  const handleSaveProgramMeta = () => {
    commitProgram({
      ...programRef.current,
      name: programMetaDraft.name.trim() || programRef.current.name,
      description: programMetaDraft.description.trim(),
      updatedAt: new Date().toISOString()
    });
    setEditingProgramMeta(false);
  };

  const handleCancelProgramMeta = () => {
    setProgramMetaDraft({
      name: program.name ?? '',
      description: program.description ?? ''
    });
    setEditingProgramMeta(false);
  };

  const stretchIcons = {
    matin: Sunrise,
    midi: Sun,
    soir: Sunset
  };

  const patchEditedMeta = (patch) => {
    setEditedData((prev) => ({
      ...prev,
      meta: { ...normalizeExerciseMeta(prev), ...patch }
    }));
  };

  const handleEditDayHeader = (dayKey) => {
    const day = program.schedule[dayKey];
    if (!day) return;
    setEditingDayHeaderKey(dayKey);
    setDayHeaderDraft({
      name: day.name ?? '',
      focus: day.focus ?? '',
      duration: day.duration ?? ''
    });
  };

  const handleSaveDayHeader = (dayKey) => {
    const updatedProgram = { ...programRef.current, updatedAt: new Date().toISOString(), schedule: { ...programRef.current.schedule } };
    const day = { ...updatedProgram.schedule[dayKey] };
    day.name = dayHeaderDraft.name;
    day.focus = dayHeaderDraft.focus;
    day.duration = dayHeaderDraft.duration;
    updatedProgram.schedule[dayKey] = day;
    commitProgram(updatedProgram);
    setEditingDayHeaderKey(null);
  };

  const handleCancelDayHeader = () => {
    setEditingDayHeaderKey(null);
  };

  const handleEditExercise = (dayKey, exerciseId) => {
    const exercise = program.schedule[dayKey].exercises.find((ex) => ex.id === exerciseId);
    setEditingExercise({ dayKey, exerciseId });
    setEditedData({
      ...exercise,
      meta: normalizeExerciseMeta(exercise),
      programCategory: resolveProgramExerciseCategory(exercise),
      cardioKind: exercise.cardioKind || resolveCardioKindForExercise(exercise)
    });
  };

  const handleEditVariantExercise = (dayKey, variantKey, exerciseId) => {
    const list = program.schedule[dayKey]?.salleVariants?.[variantKey]?.exercises;
    const exercise = list?.find((ex) => ex.id === exerciseId);
    if (!exercise) return;
    setEditingExercise({ dayKey, exerciseId, variantKey });
    setEditedData({
      ...exercise,
      meta: normalizeExerciseMeta(exercise),
      programCategory: resolveProgramExerciseCategory(exercise),
      cardioKind: exercise.cardioKind || resolveCardioKindForExercise(exercise)
    });
  };

  const handleSaveExercise = () => {
    if (!editingExercise) return;
    const updatedProgram = { ...programRef.current, schedule: { ...programRef.current.schedule } };
    const day = { ...updatedProgram.schedule[editingExercise.dayKey] };

    if (editingExercise.variantKey) {
      const vk = editingExercise.variantKey;
      const variants = { ...day.salleVariants };
      const v = { ...variants[vk], exercises: [...(variants[vk].exercises || [])] };
      const idx = v.exercises.findIndex((ex) => ex.id === editingExercise.exerciseId);
      if (idx !== -1) {
        const merged = { ...v.exercises[idx], ...editedData };
        const { exercise: savedExercise } = normalizeExercisePrescription(merged);
        v.exercises[idx] = {
          ...savedExercise,
          meta: normalizeExerciseMeta(savedExercise)
        };
        variants[vk] = v;
        day.salleVariants = variants;
      }
    } else {
      day.exercises = [...(day.exercises || [])];
      const exerciseIndex = day.exercises.findIndex((ex) => ex.id === editingExercise.exerciseId);
      if (exerciseIndex !== -1) {
        const merged = { ...day.exercises[exerciseIndex], ...editedData };
        const { exercise: savedExercise } = normalizeExercisePrescription(merged);
        day.exercises[exerciseIndex] = {
          ...savedExercise,
          meta: normalizeExerciseMeta(savedExercise)
        };
      }
    }
    updatedProgram.schedule[editingExercise.dayKey] = day;
    commitProgram(updatedProgram);
    setEditingExercise(null);
    setEditedData({});
  };

  useEffect(() => {
    if (!isFractionneBankKey(pickerSelectedKey)) return;
    const preset = intervalPresetFromBankKey(pickerSelectedKey);
    setPickerIntervalActiveMin(String(preset.activeMin));
    setPickerIntervalRecoveryMin(String(preset.recoveryMin));
    setPickerIntervalRounds(String(preset.rounds));
    setPickerVolumeMode('interval');
  }, [pickerSelectedKey]);

  const pickerIsFractionne = isFractionneBankKey(pickerSelectedKey);

  const openExerciseBankPicker = (dayKey, variantKey = null) => {
    const day = program?.schedule?.[dayKey];
    const hasSalleVariants = weekAlternationEnabled && Boolean(day?.salleVariants?.semaineA || day?.salleVariants?.semaineB);
    const defaultVariantTarget = hasSalleVariants
      ? variantKey
        ? PICKER_TARGET_VARIANTS.SALLE
        : PICKER_TARGET_VARIANTS.MAIN
      : PICKER_TARGET_VARIANTS.MAIN;
    const defaultWeekTarget =
      variantKey === 'semaineB' ? PICKER_TARGET_WEEKS.B : PICKER_TARGET_WEEKS.A;

    setPickerContext({ dayKey, variantKey });
    setPickerQuery('');
    setPickerSelectedKey('');
    setPickerVolumeMode('reps');
    setPickerRepsScope(REPS_SCOPES.TOTAL);
    setPickerTargetVariant(defaultVariantTarget);
    setPickerTargetWeek(defaultWeekTarget);
    setPickerSets('3');
    setPickerReps('10');
    setPickerRepsPerHand('10');
    setPickerRepsPerSide('10');
    setPickerSeconds('30');
    setPickerMinutes('1');
    setPickerWeight('');
    setPickerInsertAt('end');
    setShowExerciseBankPicker(true);
  };

  const buildSeriesFromPicker = () => {
    if (pickerIsFractionne || pickerVolumeMode === 'interval') {
      const label = buildIntervalSeriesLabel({
        activeMin: parseFloat(String(pickerIntervalActiveMin).replace(',', '.')),
        recoveryMin: parseFloat(String(pickerIntervalRecoveryMin).replace(',', '.')),
        rounds: parseInt(pickerIntervalRounds || '0', 10),
        preset: intervalPresetFromBankKey(pickerSelectedKey).preset
      });
      return label || 'Fractionné';
    }
    if (pickerVolumeMode === 'seconds' || pickerVolumeMode === 'minutes') {
      const sets = Math.max(1, parseInt(pickerSets || '1', 10) || 1);
      const duration =
        pickerVolumeMode === 'seconds'
          ? Math.max(1, parseInt(pickerSeconds || '30', 10) || 30)
          : Math.max(1, parseInt(pickerMinutes || '1', 10) || 1);
      return buildSeriesFromEditorPrescription({
        volumeMode: pickerVolumeMode,
        setCount: sets,
        repsMin: duration,
        repsMax: duration,
        repsScope: 'total',
        useRange: false
      });
    }
    const sets = Math.max(1, parseInt(pickerSets || '0', 10));
    if (pickerRepsScope === REPS_SCOPES.PER_HAND) {
      const repsPerHand = Math.max(1, parseInt(pickerRepsPerHand || '0', 10));
      return `${sets}×${repsPerHand}/main`;
    }
    if (pickerRepsScope === REPS_SCOPES.PER_SIDE) {
      const repsPerSide = Math.max(1, parseInt(pickerRepsPerSide || '0', 10));
      return `${sets}×${repsPerSide}/côté`;
    }
    const reps = Math.max(1, parseInt(pickerReps || '0', 10));
    return `${sets}×${reps}`;
  };

  const inferProgramCategoryFromDatabase = (dbEx) => {
    const txt = `${dbEx?.category || ''} ${dbEx?.equipment || ''}`.toLowerCase();
    if (txt.includes('abdo') || txt.includes('core') || txt.includes('gainage')) return 'core';
    if (txt.includes('course') || txt.includes('cardio') || txt.includes('natation') || txt.includes('boxe')) return 'cardio';
    if (txt.includes('poids du corps') || txt.includes('barre de traction') || txt.includes('parall')) return 'street_workout';
    return 'muscu';
  };

  const handleConfirmExerciseBankAdd = () => {
    if (!pickerContext.dayKey || !pickerSelectedKey) return;
    const dbEx = exerciseDatabase[pickerSelectedKey];
    if (!dbEx) return;

    setShowExerciseBankPicker(false);
    setEditingExercise(null);

    window.setTimeout(() => {

    const newEx = createDefaultExercise();
    const series = buildSeriesFromPicker();
    const isFractionne = pickerIsFractionne;
    const timeSets = Math.max(1, parseInt(pickerSets || '1', 10) || 1);
    const timeDuration =
      pickerVolumeMode === 'seconds'
        ? Math.max(1, parseInt(pickerSeconds || '30', 10) || 30)
        : pickerVolumeMode === 'minutes'
          ? Math.max(1, parseInt(pickerMinutes || '1', 10) || 1)
          : null;
    const timePrescription =
      !isFractionne && (pickerVolumeMode === 'seconds' || pickerVolumeMode === 'minutes')
        ? {
            volumeMode: pickerVolumeMode,
            setCount: timeSets,
            repsMin: timeDuration,
            repsMax: timeDuration,
            repsScope: 'total',
            useRange: false
          }
        : null;
    const category = isFractionne ? 'cardio' : inferProgramCategoryFromDatabase(dbEx);
    const intervalConfig = isFractionne
      ? normalizeIntervalConfig({
          ...intervalPresetFromBankKey(pickerSelectedKey),
          activeMin: parseFloat(String(pickerIntervalActiveMin).replace(',', '.')),
          recoveryMin: parseFloat(String(pickerIntervalRecoveryMin).replace(',', '.')),
          rounds: parseInt(pickerIntervalRounds || '0', 10)
        })
      : null;
    const meta = {
      ...normalizeExerciseMeta(newEx),
      volumeMode: isFractionne ? 'interval' : pickerVolumeMode,
      targetLoadKg: pickerWeight ? String(pickerWeight) : '',
      repsScope: pickerVolumeMode === 'reps' ? pickerRepsScope : '',
      repsPerHand:
        pickerVolumeMode === 'reps' && pickerRepsScope === REPS_SCOPES.PER_HAND
          ? Math.max(1, parseInt(pickerRepsPerHand || '0', 10))
          : '',
      repsPerSide:
        pickerVolumeMode === 'reps' && pickerRepsScope === REPS_SCOPES.PER_SIDE
          ? Math.max(1, parseInt(pickerRepsPerSide || '0', 10))
          : '',
      ...(timePrescription ? editorPrescriptionToMeta(timePrescription) : {}),
      ...(pickerVolumeMode === 'reps'
        ? (() => {
            const setCount = Math.max(1, parseInt(pickerSets || '1', 10) || 1);
            const repsCount =
              pickerRepsScope === REPS_SCOPES.PER_HAND
                ? Math.max(1, parseInt(pickerRepsPerHand || '0', 10) || 1)
                : pickerRepsScope === REPS_SCOPES.PER_SIDE
                  ? Math.max(1, parseInt(pickerRepsPerSide || '0', 10) || 1)
                  : Math.max(1, parseInt(pickerReps || '0', 10) || 1);
            return {
              setCount,
              repsMin: repsCount,
              repsMax: repsCount,
              prescriptionNormalized: true
            };
          })()
        : {}),
      ...(intervalConfig
        ? { intervalConfig, intervalPreset: pickerSelectedKey }
        : {})
    };
    const built = {
      ...newEx,
      databaseKey: pickerSelectedKey,
      name: isFractionne && pickerSelectedKey === 'fractionné' ? 'Fractionné' : dbEx.name || pickerSelectedKey,
      series,
      rest: isFractionne ? 60 : pickerVolumeMode === 'reps' ? 90 : 30,
      intensity: isFractionne ? 'heavy' : pickerVolumeMode === 'reps' ? 'moderate' : 'light',
      materiel: dbEx.equipment || '',
      notes: getExerciseProgramNotes(dbEx),
      programCategory: category,
      programSubType: isFractionne ? 'running_interval' : '',
      cardioKind: category === 'cardio' ? 'running' : '',
      meta
    };

    const updatedProgram = { ...programRef.current, schedule: { ...programRef.current.schedule } };
    const day = { ...updatedProgram.schedule[pickerContext.dayKey] };
    const hasSalleVariants =
      weekAlternationEnabled && Boolean(day?.salleVariants?.semaineA || day?.salleVariants?.semaineB);

    const pushBuiltExercise = (targetList) => {
      const clone = {
        ...built,
        id: `ex_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
        addedToProgramAt: new Date().toISOString().slice(0, 10)
      };
      return { list: insertAtVisibleIndex(targetList, clone, pickerInsertAt), clone };
    };

    let lastInsertedExercise = null;

    const shouldAddToMain =
      pickerTargetVariant === PICKER_TARGET_VARIANTS.MAIN ||
      pickerTargetVariant === PICKER_TARGET_VARIANTS.ALL ||
      !hasSalleVariants;

    const shouldAddToWeekA =
      hasSalleVariants &&
      (pickerTargetVariant === PICKER_TARGET_VARIANTS.SALLE ||
        pickerTargetVariant === PICKER_TARGET_VARIANTS.ALL) &&
      (pickerTargetWeek === PICKER_TARGET_WEEKS.A || pickerTargetWeek === PICKER_TARGET_WEEKS.ALL);

    const shouldAddToWeekB =
      hasSalleVariants &&
      (pickerTargetVariant === PICKER_TARGET_VARIANTS.SALLE ||
        pickerTargetVariant === PICKER_TARGET_VARIANTS.ALL) &&
      (pickerTargetWeek === PICKER_TARGET_WEEKS.B || pickerTargetWeek === PICKER_TARGET_WEEKS.ALL);

    if (shouldAddToMain) {
      const placed = pushBuiltExercise(day.exercises || []);
      day.exercises = placed.list;
      lastInsertedExercise = placed.clone;
    }

    if (hasSalleVariants && (shouldAddToWeekA || shouldAddToWeekB)) {
      const variants = { ...day.salleVariants };
      if (shouldAddToWeekA && variants.semaineA) {
        const placed = pushBuiltExercise(variants.semaineA?.exercises || []);
        variants.semaineA = { ...variants.semaineA, exercises: placed.list };
        lastInsertedExercise = placed.clone;
      }
      if (shouldAddToWeekB && variants.semaineB) {
        const placed = pushBuiltExercise(variants.semaineB?.exercises || []);
        variants.semaineB = { ...variants.semaineB, exercises: placed.list };
        lastInsertedExercise = placed.clone;
      }
      day.salleVariants = variants;
    }

    updatedProgram.schedule[pickerContext.dayKey] = day;
    const insertedDayKey = pickerContext.dayKey;
    const insertedVariantKey =
      pickerTargetVariant === PICKER_TARGET_VARIANTS.SALLE &&
      pickerTargetWeek !== PICKER_TARGET_WEEKS.ALL
        ? pickerTargetWeek
        : null;
    commitProgram(updatedProgram);

    if (lastInsertedExercise) {
      const anchorId = getProgramExerciseAnchorId(
        insertedDayKey,
        insertedVariantKey,
        lastInsertedExercise.id
      );
      setSelectedDayKey(insertedDayKey);
      window.setTimeout(() => {
        const el = document.getElementById(anchorId);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setFlashExerciseAnchorId(anchorId);
        window.setTimeout(() => {
          setFlashExerciseAnchorId((cur) => (cur === anchorId ? null : cur));
        }, 2200);
      }, 40);
    }
    }, 0);
  };

  const applyBankExerciseToEditedData = (bankKey) => {
    const dbEx = exerciseDatabase[bankKey];
    if (!dbEx) return;
    const category = inferProgramCategoryFromDatabase(dbEx);
    setEditedData((prev) => ({
      ...prev,
      name: dbEx.name || bankKey,
      materiel: dbEx.equipment || prev.materiel || '',
      notes: prev.notes?.trim() ? prev.notes : getExerciseProgramNotes(dbEx),
      programCategory: category,
      cardioKind: category === 'cardio' ? prev.cardioKind || 'running' : ''
    }));
  };

  const renderExerciseEditor = () => {
    const m = normalizeExerciseMeta(editedData);
    const cat = editedData.programCategory || 'muscu';
    const cardioK = editedData.cardioKind || '';

    return (
      <div className="space-y-3">
        <div className="grid grid-cols-1 gap-3">
          <ExerciseBankNameAutocomplete
            value={editedData.name || ''}
            onChange={(name) => setEditedData((prev) => ({ ...prev, name }))}
            onSelectBankExercise={applyBankExerciseToEditedData}
            exerciseBankRows={exerciseBankRows}
          />
          <ProgramPrescriptionPickers
            exercise={editedData}
            onExerciseChange={(next) => setEditedData({ ...next, meta: normalizeExerciseMeta(next) })}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="block text-xs text-slate-400">
            Catégorie
            <select
              value={cat}
              onChange={(e) =>
                setEditedData({
                  ...editedData,
                  programCategory: e.target.value,
                  cardioKind: e.target.value === 'cardio' ? editedData.cardioKind || 'running' : '',
                  programSubType: e.target.value !== 'cardio' ? editedData.programSubType : ''
                })
              }
              className="mt-1 w-full bg-black border border-[#0F4C5C]/50 rounded px-3 py-2 text-sm"
            >
              {PROGRAM_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
          {cat === 'muscu' && (
            <label className="block text-xs text-slate-400">
              Schéma / type de travail
              <select
                value={m.pattern || ''}
                onChange={(e) => patchEditedMeta({ pattern: e.target.value })}
                className="mt-1 w-full bg-black border border-[#0F4C5C]/50 rounded px-3 py-2 text-sm"
              >
                {MUSCU_PATTERNS.map((p) => (
                  <option key={p.id || 'none'} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        {cat === 'cardio' && (
          <div className="rounded-lg border border-cyan-500/30 bg-cyan-950/20 p-3 space-y-3">
            <div className="text-xs font-semibold text-cyan-200">Cardio — détail</div>
            <label className="block text-xs text-slate-400">
              Type de cardio
              <select
                value={cardioK || 'running'}
                onChange={(e) => setEditedData({ ...editedData, cardioKind: e.target.value })}
                className="mt-1 w-full bg-black border border-[#0F4C5C]/50 rounded px-3 py-2 text-sm"
              >
                {CARDIO_KINDS.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.label}
                  </option>
                ))}
              </select>
            </label>

            {cardioK === 'running' && (
              <>
                <label className="block text-xs text-slate-400">
                  Type de course
                  <select
                    value={editedData.programSubType || 'running_easy'}
                    onChange={(e) => setEditedData({ ...editedData, programSubType: e.target.value })}
                    className="mt-1 w-full bg-black border border-[#0F4C5C]/50 rounded px-3 py-2 text-sm"
                  >
                    {RUNNING_SUBTYPES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </label>
                {editedData.programSubType === 'running_interval' && (
                  <div className="rounded border border-amber-500/30 bg-amber-950/15 p-2 space-y-2">
                    <p className="text-[11px] text-amber-200/90">Structure fractionné (effort / récup / tours)</p>
                    <div className="grid grid-cols-3 gap-2">
                      <label className="text-xs text-slate-400">
                        Effort (min)
                        <input
                          type="number"
                          min="0.25"
                          step="0.25"
                          value={m.intervalConfig?.activeMin ?? 1}
                          onChange={(e) => {
                            const next = normalizeIntervalConfig({
                              ...(m.intervalConfig || {}),
                              activeMin: parseFloat(e.target.value)
                            });
                            patchEditedMeta({ intervalConfig: next });
                            if (next) {
                              setEditedData((prev) => ({
                                ...prev,
                                series: buildIntervalSeriesLabel(next)
                              }));
                            }
                          }}
                          className="mt-1 w-full bg-black border border-[#0F4C5C]/50 rounded px-2 py-1 text-sm"
                        />
                      </label>
                      <label className="text-xs text-slate-400">
                        Récup (min)
                        <input
                          type="number"
                          min="0"
                          step="0.25"
                          value={m.intervalConfig?.recoveryMin ?? 1}
                          onChange={(e) => {
                            const next = normalizeIntervalConfig({
                              ...(m.intervalConfig || {}),
                              recoveryMin: parseFloat(e.target.value)
                            });
                            patchEditedMeta({ intervalConfig: next });
                            if (next) {
                              setEditedData((prev) => ({
                                ...prev,
                                series: buildIntervalSeriesLabel(next)
                              }));
                            }
                          }}
                          className="mt-1 w-full bg-black border border-[#0F4C5C]/50 rounded px-2 py-1 text-sm"
                        />
                      </label>
                      <label className="text-xs text-slate-400">
                        Tours
                        <input
                          type="number"
                          min="1"
                          value={m.intervalConfig?.rounds ?? 8}
                          onChange={(e) => {
                            const next = normalizeIntervalConfig({
                              ...(m.intervalConfig || {}),
                              rounds: parseInt(e.target.value, 10)
                            });
                            patchEditedMeta({ intervalConfig: next });
                            if (next) {
                              setEditedData((prev) => ({
                                ...prev,
                                series: buildIntervalSeriesLabel(next)
                              }));
                            }
                          }}
                          className="mt-1 w-full bg-black border border-[#0F4C5C]/50 rounded px-2 py-1 text-sm"
                        />
                      </label>
                    </div>
                  </div>
                )}
                {editedData.programSubType !== 'running_interval' && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  <label className="text-xs text-slate-400">
                    Distance (km)
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      value={m.distanceKm ?? ''}
                      onChange={(e) =>
                        patchEditedMeta({
                          distanceKm: e.target.value === '' ? '' : parseFloat(e.target.value)
                        })
                      }
                      className="mt-1 w-full bg-black border border-[#0F4C5C]/50 rounded px-2 py-1 text-sm"
                    />
                  </label>
                  <label className="text-xs text-slate-400">
                    Durée cible (min)
                    <input
                      type="number"
                      min="0"
                      value={m.durationMin ?? ''}
                      onChange={(e) =>
                        patchEditedMeta({
                          durationMin: e.target.value === '' ? '' : parseInt(e.target.value, 10)
                        })
                      }
                      className="mt-1 w-full bg-black border border-[#0F4C5C]/50 rounded px-2 py-1 text-sm"
                    />
                  </label>
                  <label className="text-xs text-slate-400">
                    Allure cible
                    <input
                      type="text"
                      value={m.targetPace || ''}
                      onChange={(e) => patchEditedMeta({ targetPace: e.target.value })}
                      className="mt-1 w-full bg-black border border-[#0F4C5C]/50 rounded px-2 py-1 text-sm"
                      placeholder="5:00/km"
                    />
                  </label>
                  <label className="text-xs text-slate-400">
                    Zone FC / note
                    <input
                      type="text"
                      value={m.targetHrZone || ''}
                      onChange={(e) => patchEditedMeta({ targetHrZone: e.target.value })}
                      className="mt-1 w-full bg-black border border-[#0F4C5C]/50 rounded px-2 py-1 text-sm"
                      placeholder="Z2, 140-150…"
                    />
                  </label>
                </div>
                )}
              </>
            )}

            {cardioK === 'jump_rope' && (
              <>
                <label className="block text-xs text-slate-400">
                  Mode
                  <select
                    value={m.jumpRopeMode || 'time'}
                    onChange={(e) => patchEditedMeta({ jumpRopeMode: e.target.value })}
                    className="mt-1 w-full bg-black border border-[#0F4C5C]/50 rounded px-3 py-2 text-sm"
                  >
                    {JUMP_ROPE_MODES.map((j) => (
                      <option key={j.id} value={j.id}>
                        {j.label}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  {(m.jumpRopeMode === 'time' || !m.jumpRopeMode) && (
                    <label className="text-xs text-slate-400">
                      Durée (min)
                      <input
                        type="number"
                        min="0"
                        value={m.jumpRopeDurationMin ?? ''}
                        onChange={(e) =>
                          patchEditedMeta({
                            jumpRopeDurationMin:
                              e.target.value === '' ? '' : parseInt(e.target.value, 10)
                          })
                        }
                        className="mt-1 w-full bg-black border border-[#0F4C5C]/50 rounded px-2 py-1 text-sm"
                      />
                    </label>
                  )}
                  {m.jumpRopeMode === 'reps' && (
                    <label className="text-xs text-slate-400">
                      Nombre de sauts
                      <input
                        type="number"
                        min="0"
                        value={m.jumpCount ?? ''}
                        onChange={(e) =>
                          patchEditedMeta({
                            jumpCount: e.target.value === '' ? '' : parseInt(e.target.value, 10)
                          })
                        }
                        className="mt-1 w-full bg-black border border-[#0F4C5C]/50 rounded px-2 py-1 text-sm"
                      />
                    </label>
                  )}
                  {m.jumpRopeMode === 'rounds' && (
                    <>
                      <label className="text-xs text-slate-400">
                        Rounds
                        <input
                          type="number"
                          min="1"
                          value={m.rounds ?? ''}
                          onChange={(e) =>
                            patchEditedMeta({
                              rounds: e.target.value === '' ? '' : parseInt(e.target.value, 10)
                            })
                          }
                          className="mt-1 w-full bg-black border border-[#0F4C5C]/50 rounded px-2 py-1 text-sm"
                        />
                      </label>
                      <label className="text-xs text-slate-400 col-span-2">
                        Détail des rounds
                        <input
                          type="text"
                          value={m.roundDetail || ''}
                          onChange={(e) => patchEditedMeta({ roundDetail: e.target.value })}
                          className="mt-1 w-full bg-black border border-[#0F4C5C]/50 rounded px-2 py-1 text-sm"
                        />
                      </label>
                    </>
                  )}
                </div>
              </>
            )}

            {cardioK === 'other' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                <label className="text-xs text-slate-400">
                  Activité (vélo, rameur…)
                  <input
                    type="text"
                    value={m.otherCardioLabel || ''}
                    onChange={(e) => patchEditedMeta({ otherCardioLabel: e.target.value })}
                    className="mt-1 w-full bg-black border border-[#0F4C5C]/50 rounded px-2 py-1 text-sm"
                  />
                </label>
                <label className="text-xs text-slate-400">
                  Durée (min)
                  <input
                    type="number"
                    min="0"
                    value={m.durationMin ?? ''}
                    onChange={(e) =>
                      patchEditedMeta({
                        durationMin: e.target.value === '' ? '' : parseInt(e.target.value, 10)
                      })
                    }
                    className="mt-1 w-full bg-black border border-[#0F4C5C]/50 rounded px-2 py-1 text-sm"
                  />
                </label>
              </div>
            )}
          </div>
        )}

        {(cat === 'street_workout' || cat === 'core') && (
          <label className="block text-xs text-slate-400">
            Détail (optionnel)
            <input
              type="text"
              value={m.streetOrCoreDetail || ''}
              onChange={(e) => patchEditedMeta({ streetOrCoreDetail: e.target.value })}
              className="mt-1 w-full bg-black border border-[#0F4C5C]/50 rounded px-3 py-2 text-sm"
              placeholder="Ex: tractions, dips, planche…"
            />
          </label>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            type="text"
            value={editedData.materiel || ''}
            onChange={(e) => setEditedData({ ...editedData, materiel: e.target.value })}
            className="bg-black border border-[#0F4C5C]/50 rounded px-3 py-2 text-sm"
            placeholder="Matériel"
          />
          <select
            value={editedData.intensity || 'moderate'}
            onChange={(e) => setEditedData({ ...editedData, intensity: e.target.value })}
            className="bg-black border border-[#0F4C5C]/50 rounded px-3 py-2 text-sm"
          >
            <option value="light">Léger</option>
            <option value="moderate">Modéré</option>
            <option value="heavy">Lourd</option>
            <option value="max">Maximum</option>
          </select>
          <input
            type="number"
            value={editedData.rest ?? ''}
            onChange={(e) =>
              setEditedData({ ...editedData, rest: e.target.value === '' ? '' : parseInt(e.target.value, 10) })
            }
            className="bg-black border border-[#0F4C5C]/50 rounded px-3 py-2 text-sm"
            placeholder="Repos (sec)"
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="block text-xs text-slate-400">
            Type série (legacy : circuit, superset…)
            <input
              type="text"
              value={editedData.type || 'standard'}
              onChange={(e) => setEditedData({ ...editedData, type: e.target.value })}
              className="mt-1 w-full bg-black border border-[#0F4C5C]/50 rounded px-3 py-2 text-sm"
              placeholder="standard"
            />
          </label>
          <label className="block text-xs text-slate-400">
            Charge cible (kg, optionnel)
            <input
              type="text"
              value={m.targetLoadKg ?? ''}
              onChange={(e) => patchEditedMeta({ targetLoadKg: e.target.value })}
              className="mt-1 w-full bg-black border border-[#0F4C5C]/50 rounded px-3 py-2 text-sm"
            />
          </label>
        </div>
        <textarea
          value={editedData.notes || ''}
          onChange={(e) => setEditedData({ ...editedData, notes: e.target.value })}
          className="w-full bg-black border border-[#0F4C5C]/50 rounded px-3 py-2 text-sm"
          rows="2"
          placeholder="Notes techniques"
        />
        <div className="rounded-lg border border-teal-500/40 bg-teal-950/20 p-3 space-y-2">
          <div className="text-xs font-semibold text-teal-100 flex items-center gap-2">
            <Layers size={16} className="text-teal-300" />
            Pyramide (volume guidé par tes séries × reps)
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(editedData.pyramidTemplate?.enabled)}
              onChange={(e) => {
                const en = e.target.checked;
                setEditedData({
                  ...editedData,
                  pyramidTemplate: en
                    ? {
                        enabled: true,
                        preset: editedData.pyramidTemplate?.preset || 'auto',
                        ...(editedData.pyramidTemplate?.preset === 'custom'
                          ? {
                              customPeak: editedData.pyramidTemplate?.customPeak ?? 5,
                              customMode: editedData.pyramidTemplate?.customMode || 'full'
                            }
                          : {})
                      }
                    : { enabled: false, preset: 'off' }
                });
              }}
            />
            Activer un modèle pyramide pour cet exercice
          </label>
          {editedData.pyramidTemplate?.enabled ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              <label className="block text-xs text-slate-400">
                Préréglage
                <select
                  value={editedData.pyramidTemplate?.preset || 'auto'}
                  onChange={(e) => {
                    const preset = e.target.value;
                    setEditedData({
                      ...editedData,
                      pyramidTemplate: {
                        enabled: true,
                        preset,
                        ...(preset === 'custom'
                          ? {
                              customPeak: editedData.pyramidTemplate?.customPeak ?? 5,
                              customMode: editedData.pyramidTemplate?.customMode || 'full'
                            }
                          : {})
                      }
                    });
                  }}
                  className="mt-1 w-full bg-black border border-[#0F4C5C]/50 rounded px-3 py-2 text-sm"
                >
                  <option value="auto">Auto (proche du volume séries×reps)</option>
                  <option value="light">Légère</option>
                  <option value="ascending">Montante</option>
                  <option value="full">Complète</option>
                  <option value="custom">Perso (pic + mode)</option>
                </select>
              </label>
              {editedData.pyramidTemplate?.preset === 'custom' ? (
                <>
                  <label className="block text-xs text-slate-400">
                    Pic (1–25)
                    <input
                      type="number"
                      min={1}
                      max={25}
                      value={editedData.pyramidTemplate?.customPeak ?? 5}
                      onChange={(e) =>
                        setEditedData({
                          ...editedData,
                          pyramidTemplate: {
                            ...editedData.pyramidTemplate,
                            enabled: true,
                            preset: 'custom',
                            customPeak: Math.max(1, Math.min(25, parseInt(e.target.value, 10) || 1)),
                            customMode: editedData.pyramidTemplate?.customMode || 'full'
                          }
                        })
                      }
                      className="mt-1 w-full bg-black border border-[#0F4C5C]/50 rounded px-3 py-2 text-sm"
                    />
                  </label>
                  <label className="block text-xs text-slate-400">
                    Mode perso
                    <select
                      value={editedData.pyramidTemplate?.customMode || 'full'}
                      onChange={(e) =>
                        setEditedData({
                          ...editedData,
                          pyramidTemplate: {
                            ...editedData.pyramidTemplate,
                            enabled: true,
                            preset: 'custom',
                            customMode: e.target.value === 'ascending' ? 'ascending' : 'full'
                          }
                        })
                      }
                      className="mt-1 w-full bg-black border border-[#0F4C5C]/50 rounded px-3 py-2 text-sm"
                    >
                      <option value="full">Complète 1..n..1</option>
                      <option value="ascending">Montante 1..n</option>
                    </select>
                  </label>
                </>
              ) : null}
              <p className="text-[11px] text-slate-500 md:col-span-2">
                La variation du jour (Défis) reste prioritaire sur Aujourd’hui si tu en définis une pour cette date.
              </p>
            </div>
          ) : null}
        </div>
        <div className="flex gap-2">
          <Button onClick={handleSaveExercise} className="bg-green-600 hover:bg-green-700 text-white px-3 py-1 text-sm">
            <Save size={14} className="mr-1" />
            Sauver
          </Button>
          <Button onClick={cancelEdit} className="bg-slate-600 hover:bg-slate-700 text-white px-3 py-1 text-sm">
            <X size={14} className="mr-1" />
            Annuler
          </Button>
        </div>
      </div>
    );
  };

  // ───────────────────────────────────────────────────────────────────────
  // Étirements : édition individuelle via StretchSlotsEditor + banque
  // ───────────────────────────────────────────────────────────────────────
  // Le composant StretchSlotsEditor gère l'ajout (avec picker recherche live),
  // la suppression, le réordonnancement et l'édition de durée par item.
  // Il appelle `handleStretchSlotsChange` avec le nouveau objet
  // { matin: [...], midi: [...], soir: [...] } à persister.
  const handleStretchSlotsChange = useCallback(
    (dayKey, newEtirements) => {
      const base = programRef.current;
      const updatedProgram = {
        ...base,
        updatedAt: new Date().toISOString(),
        schedule: { ...base.schedule }
      };
      updatedProgram.schedule[dayKey] = {
        ...updatedProgram.schedule[dayKey],
        etirements: newEtirements
      };
      commitProgram(updatedProgram);
    },
    [commitProgram]
  );

  // Helpers legacy conservés en cas d'utilisation externe (no-op si plus appelés)
  const handleEditStretch = () => {};
  const handleSaveStretch = () => {};

  const cancelEdit = () => {
    setEditingExercise(null);
    setEditingStretch(null);
    setEditedData({});
  };

  const DELETE_EXO_CONFIRM =
    "Supprimer définitivement cet exercice du programme ?\n\n" +
    "Les reps et séances déjà enregistrées dans le calendrier ne sont pas effacées.";

  const deleteSelectionConfirm = (count) =>
    count === 1
      ? DELETE_EXO_CONFIRM
      : `Supprimer définitivement ${count} exercices du programme ?\n\nLes reps et séances déjà enregistrées dans le calendrier ne sont pas effacées.`;

  const pruneExerciseFromSelection = useCallback((dayKey, slot, exerciseId) => {
    setSelectedExerciseIdsByDay((prev) => ({
      ...prev,
      [dayKey]: removeExerciseFromSelection(prev[dayKey], slot, exerciseId)
    }));
  }, []);

  const pruneSlotFromDaySelection = useCallback((dayKey, slot) => {
    setSelectedExerciseIdsByDay((prev) => ({
      ...prev,
      [dayKey]: dropSlotFromSelection(prev[dayKey], slot)
    }));
  }, []);

  const pruneSlotFromAllDaysSelection = useCallback((slot) => {
    setSelectedExerciseIdsByDay((prev) => {
      const next = {};
      Object.keys(prev).forEach((dayKey) => {
        next[dayKey] = dropSlotFromSelection(prev[dayKey], slot);
      });
      return next;
    });
  }, []);

  const cancelEditIfExerciseRemoved = (dayKey, slot, exerciseId) => {
    const editingSlot = editingExercise?.variantKey || PROGRAM_EXERCISE_SLOTS.MAIN;
    if (
      editingExercise?.dayKey === dayKey &&
      String(editingExercise?.exerciseId) === String(exerciseId) &&
      editingSlot === slot
    ) {
      cancelEdit();
    }
  };

  const handleDeleteExerciseFromProgram = (dayKey, exerciseId) => {
    const base = programRef.current;
    const updatedProgram = {
      ...base,
      updatedAt: new Date().toISOString(),
      schedule: { ...base.schedule },
    };
    const day = { ...updatedProgram.schedule[dayKey] };
    day.exercises = (day.exercises || []).filter((ex) => ex.id !== exerciseId);
    updatedProgram.schedule[dayKey] = day;
    commitProgram(updatedProgram);
    pruneExerciseFromSelection(dayKey, PROGRAM_EXERCISE_SLOTS.MAIN, exerciseId);
    cancelEditIfExerciseRemoved(dayKey, PROGRAM_EXERCISE_SLOTS.MAIN, exerciseId);
  };

  const handleDeleteVariantExercise = (dayKey, variantKey, exerciseId) => {
    const base = programRef.current;
    const updatedProgram = {
      ...base,
      updatedAt: new Date().toISOString(),
      schedule: { ...base.schedule },
    };
    const day = { ...updatedProgram.schedule[dayKey] };
    const variants = { ...day.salleVariants };
    const v = { ...variants[variantKey], exercises: [...(variants[variantKey].exercises || [])] };
    v.exercises = v.exercises.filter((ex) => ex.id !== exerciseId);
    variants[variantKey] = v;
    day.salleVariants = variants;
    updatedProgram.schedule[dayKey] = day;
    commitProgram(updatedProgram);
    pruneExerciseFromSelection(dayKey, variantKey, exerciseId);
    cancelEditIfExerciseRemoved(dayKey, variantKey, exerciseId);
  };

  const handleDeleteSelectedExercises = (dayKey) => {
    const keys = normalizeSelectedKeys(selectedExerciseIdsByDay[dayKey] || []);
    if (!keys.length) return;
    if (!window.confirm(deleteSelectionConfirm(keys.length))) return;

    const base = programRef.current;
    const updatedProgram = {
      ...base,
      updatedAt: new Date().toISOString(),
      schedule: { ...base.schedule }
    };
    const day = updatedProgram.schedule[dayKey];
    if (!day) return;
    const stretchKeys = new Set(keys.filter((key) => key.startsWith('stretch:')));
    const circuitKeys = new Set(keys.filter((key) => key.startsWith('circuit:')));
    const exerciseKeys = keys.filter((key) => !key.startsWith('stretch:') && !key.startsWith('circuit:'));
    let nextDay = deleteSelectedExercisesFromDay(day, exerciseKeys);
    if (stretchKeys.size > 0) {
      const slots = normalizeStretchSlots(nextDay.etirements, dayKey);
      STRETCH_MOMENTS.forEach((moment) => {
        slots[moment] = (slots[moment] || []).filter(
          (st) => !stretchKeys.has(stretchSelectionKey(moment, st.id))
        );
      });
      nextDay = { ...nextDay, etirements: slots };
    }
    if (circuitKeys.size > 0) {
      nextDay = {
        ...nextDay,
        circuitIds: (nextDay.circuitIds || []).filter((id) => !circuitKeys.has(circuitSelectionKey(id)))
      };
    }
    updatedProgram.schedule[dayKey] = nextDay;
    if (selectionTouchesEditing(keys, editingExercise, dayKey)) {
      cancelEdit();
    }
    commitProgram(updatedProgram);
    setSelectedExerciseIdsByDay((prev) => ({ ...prev, [dayKey]: [] }));
  };

  const handleClearWeekBExercisesForDay = (dayKey) => {
    const dayLabel = PROGRAM_DAY_LABELS[dayKey] || dayKey;
    if (
      !window.confirm(
        tProgram(
          'program.weekB.clearDayConfirm',
          `Vider les exercices de la semaine B pour ${dayLabel} ?\n\nLa séance principale et la semaine A restent. Tu pourras rajouter des exercices B.`,
          { day: dayLabel }
        )
      )
    ) {
      return;
    }
    commitProgram(clearWeekBExercisesForDay(programRef.current, dayKey));
    pruneSlotFromDaySelection(dayKey, PROGRAM_EXERCISE_SLOTS.SEMAINE_B);
  };

  const handleRemoveWeekBVariantForDay = (dayKey) => {
    const dayLabel = PROGRAM_DAY_LABELS[dayKey] || dayKey;
    if (
      !window.confirm(
        tProgram(
          'program.weekB.removeDayConfirm',
          `Retirer la variante semaine B de ${dayLabel} ?\n\nLa séance principale et la semaine A restent.`,
          { day: dayLabel }
        )
      )
    ) {
      return;
    }
    commitProgram(removeWeekBVariantForDay(programRef.current, dayKey));
    pruneSlotFromDaySelection(dayKey, PROGRAM_EXERCISE_SLOTS.SEMAINE_B);
  };

  const handleClearAllWeekBExercises = () => {
    if (
      !window.confirm(
        tProgram(
          'program.weekB.clearAllConfirm',
          'Vider tous les exercices de la semaine B ?\n\nLe programme et la semaine A restent. L’alternance A/B est conservée, les créneaux B restent vides.'
        )
      )
    ) {
      return;
    }
    commitProgram(clearAllWeekBExercises(programRef.current));
    pruneSlotFromAllDaysSelection(PROGRAM_EXERCISE_SLOTS.SEMAINE_B);
  };

  const handleRemoveWeekBEntirely = () => {
    if (
      !window.confirm(
        tProgram(
          'program.weekB.removeAllConfirm',
          'Supprimer la semaine B du programme ?\n\nLa séance principale et la semaine A restent. L’alternance A/B sera désactivée.'
        )
      )
    ) {
      return;
    }
    commitProgram(removeWeekBFromProgram(programRef.current));
    pruneSlotFromAllDaysSelection(PROGRAM_EXERCISE_SLOTS.SEMAINE_B);
  };

  const handleReorderMainExercises = useCallback(
    (dayKey, result) => {
      if (!result.destination) return;
      const sourceIndex = result.source.index;
      const destIndex = result.destination.index;
      if (sourceIndex === destIndex) return;

      const base = programRef.current;
      const updatedProgram = {
        ...base,
        updatedAt: new Date().toISOString(),
        schedule: { ...base.schedule }
      };
      const day = { ...updatedProgram.schedule[dayKey] };
      day.exercises = reorderVisibleExercisesInList(day.exercises, sourceIndex, destIndex);
      updatedProgram.schedule[dayKey] = day;
      commitProgram(updatedProgram);
    },
    [commitProgram]
  );

  const beginMainExerciseDrag = useCallback(
    (dayKey, index, event) => {
      if (event.button != null && event.button !== 0) return;
      event.preventDefault();
      exerciseDragRef.current = { dayKey, from: index, over: index };

      const clearDropTarget = () => {
        document.querySelectorAll('.prog-ex-card.is-drop-target').forEach((el) => {
          el.classList.remove('is-drop-target');
        });
      };

      const move = (e) => {
        const el = document.elementFromPoint(e.clientX, e.clientY);
        const card = el?.closest?.('[data-prog-ex-index]');
        clearDropTarget();
        if (!card || card.getAttribute('data-prog-ex-day') !== dayKey) return;
        const over = Number(card.getAttribute('data-prog-ex-index'));
        if (!Number.isFinite(over) || over === exerciseDragRef.current?.from) return;
        exerciseDragRef.current.over = over;
        card.classList.add('is-drop-target');
      };

      const up = () => {
        const drag = exerciseDragRef.current;
        exerciseDragRef.current = null;
        clearDropTarget();
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', up);
        if (!drag || drag.from === drag.over) return;
        handleReorderMainExercises(dayKey, {
          source: { index: drag.from },
          destination: { index: drag.over }
        });
      };

      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
    },
    [handleReorderMainExercises]
  );

  const handleReorderVariantExercises = useCallback(
    (dayKey, variantKey, result) => {
      if (!result.destination) return;
      const sourceIndex = result.source.index;
      const destIndex = result.destination.index;
      if (sourceIndex === destIndex) return;

      const base = programRef.current;
      const updatedProgram = {
        ...base,
        updatedAt: new Date().toISOString(),
        schedule: { ...base.schedule }
      };
      const day = { ...updatedProgram.schedule[dayKey] };
      const variants = { ...day.salleVariants };
      const v = { ...variants[variantKey], exercises: [...(variants[variantKey].exercises || [])] };
      v.exercises = reorderArrayByIndex(v.exercises, sourceIndex, destIndex);
      variants[variantKey] = v;
      day.salleVariants = variants;
      updatedProgram.schedule[dayKey] = day;
      commitProgram(updatedProgram);
    },
    [commitProgram]
  );

  const toggleExerciseSelection = useCallback((dayKey, slot, exerciseId, checked) => {
    setSelectedExerciseIdsByDay((prev) => ({
      ...prev,
      [dayKey]: toggleExerciseSelectionKeys(prev[dayKey], slot, exerciseId, checked)
    }));
  }, []);

  const toggleDaySelectionKey = useCallback((dayKey, key, checked) => {
    setSelectedExerciseIdsByDay((prev) => {
      const keys = new Set(normalizeSelectedKeys(prev[dayKey]));
      if (checked) keys.add(key);
      else keys.delete(key);
      return { ...prev, [dayKey]: Array.from(keys) };
    });
  }, []);

  const clearExerciseSelectionForDay = useCallback((dayKey) => {
    setSelectedExerciseIdsByDay((prev) => ({ ...prev, [dayKey]: [] }));
  }, []);

  const openDuplicateModal = useCallback((sourceDayKey, items) => {
    const normalized = Array.isArray(items) ? items.filter(Boolean) : [];
    if (!sourceDayKey || normalized.length === 0) return;
    setDuplicateModal({
      open: true,
      sourceDayKey,
      items: normalized,
      selectedItemIds: normalized.map((it) => it.id),
      targetDayKeys: []
    });
  }, []);

  const closeDuplicateModal = useCallback(() => {
    setDuplicateModal({
      open: false,
      sourceDayKey: null,
      items: [],
      selectedItemIds: [],
      targetDayKeys: []
    });
  }, []);

  const toggleDuplicateItem = useCallback((id, checked) => {
    setDuplicateModal((prev) => {
      const next = new Set(prev.selectedItemIds || []);
      if (checked) next.add(id);
      else next.delete(id);
      return { ...prev, selectedItemIds: Array.from(next) };
    });
  }, []);

  const toggleDuplicateTargetDay = useCallback((dayKey, checked) => {
    setDuplicateModal((prev) => {
      const next = new Set(prev.targetDayKeys || []);
      if (checked) next.add(dayKey);
      else next.delete(dayKey);
      return { ...prev, targetDayKeys: Array.from(next) };
    });
  }, []);

  const runDuplicateItems = useCallback(() => {
    const sourceDayKey = duplicateModal.sourceDayKey;
    const selectedIds = new Set(duplicateModal.selectedItemIds || []);
    const targetDays = Array.from(new Set(duplicateModal.targetDayKeys || []));
    if (!sourceDayKey || selectedIds.size === 0 || targetDays.length === 0) return;

    const selectedItems = (duplicateModal.items || []).filter((it) => selectedIds.has(it.id));
    closeDuplicateModal();

    window.setTimeout(() => {
      const base = programRef.current;
      const updatedProgram = {
        ...base,
        updatedAt: new Date().toISOString(),
        schedule: { ...base.schedule }
      };

      const duplicateAsNew = (payload) => {
        const normalized = normalizeExercisePrescription(payload);
        const source = normalized.skipped ? payload : normalized.exercise;
        return {
          ...source,
          id: `dup_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
        };
      };

      targetDays.forEach((targetDayKey) => {
        const targetDay = { ...updatedProgram.schedule[targetDayKey] };
        const srcDay = updatedProgram.schedule[sourceDayKey];
        if (!targetDay || !srcDay) return;
        const byType = {
          exercise: selectedItems.filter((it) => it.kind === 'exercise'),
          stretch: selectedItems.filter((it) => it.kind === 'stretch'),
          circuit: selectedItems.filter((it) => it.kind === 'circuit')
        };

        if (byType.exercise.length > 0) {
          const nextDay = appendDuplicateExercisesToDay(targetDay, byType.exercise, duplicateAsNew);
          targetDay.exercises = nextDay.exercises;
          if (nextDay.salleVariants) targetDay.salleVariants = nextDay.salleVariants;
        }

        if (byType.stretch.length > 0) {
          const slots = normalizeStretchSlots(targetDay.etirements, targetDayKey);
          byType.stretch.forEach((item) => {
            const moment = item.moment && STRETCH_MOMENTS.includes(item.moment) ? item.moment : 'soir';
            slots[moment] = [...(slots[moment] || []), duplicateAsNew(item.payload)];
          });
          targetDay.etirements = slots;
        }

        if (byType.circuit.length > 0) {
          const ids = Array.isArray(targetDay.circuitIds) ? [...targetDay.circuitIds] : [];
          byType.circuit.forEach((item) => {
            const circuitId = item.payload?.circuitId;
            if (circuitId && !ids.includes(circuitId)) ids.push(circuitId);
          });
          targetDay.circuitIds = ids;
        }

        updatedProgram.schedule[targetDayKey] = targetDay;
      });

      commitProgram(updatedProgram);
    }, 0);
  }, [duplicateModal, commitProgram, closeDuplicateModal]);

  return (
    <div className="program-sport-shell space-y-6">
      {/* En-tête avec bouton retour */}
      <div className="flex items-center gap-4 mb-6">
        <Button
          onClick={onBack}
          className="flex items-center gap-2 border border-[#0F4C5C]/55 bg-black text-teal-100 hover:border-[#0F5C45]/60 hover:bg-[#0F4C5C]/15"
        >
          <ArrowLeft size={20} />
          Retour
        </Button>
        {cycle31Program ? (
          <Button
            type="button"
            onClick={() => {
              if (
                window.confirm(
                  'Organiser toutes les séries et reps du programme Cycle 3+1 ?\n\nLes formats hétérogènes (ex. « 12-15 par bras », « 15 ») seront convertis en séries × reps structurées avec métadonnées pour l’analyse Récap.'
                )
              ) {
                handleNormalizePrescriptions();
              }
            }}
            className="flex items-center gap-2 border border-violet-500/50 bg-violet-950/40 text-violet-100 hover:border-violet-400/60 hover:bg-violet-900/50"
            title="Uniformiser séries × reps sur tout le programme"
          >
            <Wand2 size={18} />
            Organiser séries & reps
          </Button>
        ) : null}
        <div className="flex-1 min-w-0">
          {!editingProgramMeta ? (
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <h1 className={`${typography.presets.h1} mb-2 break-words`}>{program.name}</h1>
                <p className="whitespace-pre-wrap text-teal-100/85">{program.description}</p>
                {normalizeResult ? (
                  <p className="mt-2 text-sm text-emerald-300/90">
                    Prescriptions organisées : {normalizeResult.updated} exercice(s) mis à jour
                    {normalizeResult.skipped > 0
                      ? ` · ${normalizeResult.skipped} laissé(s) tel(s) (AMRAP, formats spéciaux)`
                      : ''}
                  </p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => setEditingProgramMeta(true)}
                className="shrink-0 rounded-lg border border-[#0F4C5C]/60 bg-black p-2 text-teal-200 transition-colors hover:border-[#0F5C45]/55 hover:bg-[#0F4C5C]/15"
                title="Modifier le nom et la description"
                aria-label="Modifier le nom et la description du programme"
              >
                <Edit3 size={18} />
              </button>
            </div>
          ) : (
            <div className="space-y-3 max-w-2xl">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Nom du programme</label>
                <input
                  type="text"
                  value={programMetaDraft.name}
                  onChange={(e) => setProgramMetaDraft((p) => ({ ...p, name: e.target.value }))}
                  className="w-full rounded-lg border border-[#0F4C5C]/50 bg-black px-3 py-2 text-lg font-semibold text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Description</label>
                <textarea
                  value={programMetaDraft.description}
                  onChange={(e) => setProgramMetaDraft((p) => ({ ...p, description: e.target.value }))}
                  rows={4}
                  className="w-full rounded-lg border border-[#0F4C5C]/50 bg-black px-3 py-2 text-sm text-teal-100/90"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleSaveProgramMeta}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600/80 text-white hover:bg-emerald-500/90 border border-emerald-500/50"
                >
                  <Save size={16} />
                  Enregistrer
                </button>
                <button
                  type="button"
                  onClick={handleCancelProgramMeta}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#0F4C5C]/55 bg-black px-4 py-2 text-teal-100 hover:border-[#0F5C45]/55 hover:bg-[#0F4C5C]/10"
                >
                  <X size={16} />
                  Annuler
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Informations générales */}
      <Card variant="sport" className="prog-surface mb-6">
        <CardContent className="pt-6">
          <div className="flex flex-wrap items-center gap-6 text-sm text-teal-200/80">
            <div className="flex items-center gap-2">
              <Clock size={16} />
              <span>Durée: {normalizedProgram.duration} semaines</span>
            </div>
            <div className="flex items-center gap-2">
              <Dumbbell size={16} />
              <span>Objectif: {normalizedProgram.goal}</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock size={16} />
              <span>Jour de repos:</span>
              <select
                value={normalizedProgram.restConfig?.restDay || 'jeudi'}
                onChange={(e) =>
                  commitProgram({
                    ...programRef.current,
                    restConfig: {
                      ...(programRef.current.restConfig || {}),
                      restDay: e.target.value
                    },
                    updatedAt: new Date().toISOString()
                  })
                }
                className="rounded-md border border-[#0F4C5C]/55 bg-black px-2 py-1 text-teal-100"
              >
                {WEEK_DAYS.map((day) => (
                  <option key={day} value={day}>
                    {REST_DAY_LABELS[day]}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {weekAlternationEnabled ? (
        <Card variant="sport" className="prog-surface mb-6">
          <CardContent className="pt-5 space-y-3">
            <h3 className="text-sm font-semibold text-teal-100">
              {tProgram('program.weekB.toolbarTitle', 'Semaine B')}
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              {tProgram(
                'program.weekB.toolbarHint',
                'Tu peux vider seulement les exercices de la semaine B, ou supprimer la semaine B entière. La séance principale n’est pas touchée.'
              )}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleClearAllWeekBExercises}
                className="prog-soft-btn is-amber"
              >
                {tProgram('program.weekB.clearAll', 'Vider les exercices de la semaine B')}
              </button>
              <button
                type="button"
                onClick={handleRemoveWeekBEntirely}
                className="prog-soft-btn is-danger"
              >
                <Trash2 size={12} />
                {tProgram('program.weekB.removeAll', 'Supprimer la semaine B')}
              </button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      <ApeProgramProposalsPanel />

      {/* Recherche globale d'exercices (tous les jours + variantes salle) */}
      <Card variant="sport" className="prog-surface mb-6">
        <CardHeader className="border-b border-[#0F4C5C]/40 pb-2">
          <CardTitle
            className={`${typography.presets.h3} flex items-center gap-2 text-teal-100 normal-case tracking-normal`}
          >
            <Search size={20} className="shrink-0 text-teal-400" />
            {tProgram('program.detailSearch.title', programSearchFallback.title)}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <input
            type="search"
            value={exerciseSearchQuery}
            onChange={(e) => setExerciseSearchQuery(e.target.value)}
            placeholder={tProgram('program.detailSearch.placeholder', programSearchFallback.placeholder)}
            className="prog-field w-full"
            autoComplete="off"
          />
          <p className="text-xs text-teal-700">{tProgram('program.detailSearch.hint', programSearchFallback.hint)}</p>
          {exerciseSearchQuery.trim() && (
            <div className="max-h-[min(24rem,50vh)] overflow-y-auto rounded-lg border border-[#0F4C5C]/45 bg-black">
              {filteredExerciseOccurrences.length === 0 ? (
                <p className="p-4 text-sm text-slate-400">
                  {tProgram('program.detailSearch.noResults', programSearchFallback.noResults)}
                </p>
              ) : (
                <ul className="divide-y divide-[#0F4C5C]/30">
                  {filteredExerciseOccurrences.map((row) => (
                    <li key={row.key}>
                      <button
                        type="button"
                        onClick={() => scrollToProgramExercise(row)}
                        className="w-full px-4 py-3 text-left hover:bg-[#0F4C5C]/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F5C45]/45"
                      >
                        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                          <span className="text-sm font-semibold text-amber-200/95 shrink-0">{row.dayLabel}</span>
                          <span className="text-slate-500">·</span>
                          <span className="text-sm font-medium text-white">{row.exercise.name}</span>
                        </div>
                        <div className="mt-1 text-xs text-slate-400">{row.contextLine}</div>
                        <div className="mt-1 text-xs text-slate-500">
                          {[row.exercise.series, row.exercise.materiel].filter(Boolean).join(' · ')}
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Navigation jours + détail du jour sélectionné */}
      <div className="prog-days" role="tablist" aria-label="Jours de la semaine">
        {PROGRAM_WEEK_DAYS.map((dayKey) => {
          const d = program.schedule?.[dayKey];
          const isRest = (normalizedProgram.restConfig?.restDay || 'jeudi') === dayKey;
          const sub = (d?.name || d?.focus || (isRest ? 'Repos' : '—')).slice(0, 42);
          return (
            <button
              key={dayKey}
              type="button"
              role="tab"
              data-program-day={dayKey}
              aria-selected={selectedDayKey === dayKey}
              className={`prog-day-chip${selectedDayKey === dayKey ? ' is-active' : ''}${isRest ? ' is-rest' : ''}`}
              onClick={() => setSelectedDayKey(dayKey)}
            >
              <span className="prog-day-chip-abbr">{PROGRAM_DAY_SHORT[dayKey]}</span>
              <span className="prog-day-chip-sub">{sub}</span>
            </button>
          );
        })}
      </div>

      {/* Programme détaillé par jour */}
      <div className="space-y-6">
        {PROGRAM_WEEK_DAYS.filter((dayKey) => dayKey === selectedDayKey).map((dayKey) => {
          const dayData = program.schedule[dayKey];
          if (!dayData) return null;
          const visibleMainExercises = (dayData.exercises || []).filter(isVisibleProgramExercise);
          const semaineAExercises = dayData.salleVariants?.semaineA?.exercises || [];
          const semaineBExercises = dayData.salleVariants?.semaineB?.exercises || [];
          const daySelectedKeys = selectedExerciseIdsByDay[dayKey] || [];
          const daySelection = splitDaySelectionKeys(daySelectedKeys);
          const daySelectedCount = daySelection.exercise.length + daySelection.stretch.length + daySelection.circuit.length;
          const exerciseKeysForDay = () => {
            const keys = [];
            (dayData.exercises || []).forEach((ex) => {
              if (ex?.id != null) keys.push(exerciseSelectionKey(PROGRAM_EXERCISE_SLOTS.MAIN, ex.id));
            });
            [PROGRAM_EXERCISE_SLOTS.SEMAINE_A, PROGRAM_EXERCISE_SLOTS.SEMAINE_B].forEach((slot) => {
              (dayData.salleVariants?.[slot]?.exercises || []).forEach((ex) => {
                if (ex?.id != null) keys.push(exerciseSelectionKey(slot, ex.id));
              });
            });
            return keys;
          };
          const stretchKeysForDay = () => {
            const slots = normalizeStretchSlots(dayData.etirements, dayKey);
            const keys = [];
            STRETCH_MOMENTS.forEach((moment) => {
              (slots[moment] || []).forEach((st) => {
                if (st?.id != null) keys.push(stretchSelectionKey(moment, st.id));
              });
            });
            return keys;
          };
          const circuitKeysForDay = () =>
            getCircuitIdsForDay(program, dayKey).map((id) => circuitSelectionKey(id));
          const writeDaySelection = (nextKeys) => {
            setSelectedExerciseIdsByDay((prev) => ({ ...prev, [dayKey]: nextKeys }));
          };
          const openDayDuplicateSelection = () => {
            const stretchSlots = normalizeStretchSlots(dayData.etirements, dayKey);
            const stretchItems = [];
            STRETCH_MOMENTS.forEach((moment) => {
              (stretchSlots[moment] || []).forEach((st) => {
                const key = stretchSelectionKey(moment, st.id);
                if (!daySelection.stretch.includes(key)) return;
                stretchItems.push({
                  id: `stretch_${moment}_${st.id}`,
                  kind: 'stretch',
                  moment,
                  label: `${st?.name || 'Étirement'} (${moment})`,
                  payload: st
                });
              });
            });
            const circuitItems = getCircuitIdsForDay(program, dayKey)
              .filter((id) => daySelection.circuit.includes(circuitSelectionKey(id)))
              .map((id) => ({
                id: `circuit_${id}`,
                kind: 'circuit',
                label: circuitDefinitions[id]?.name || 'Circuit',
                payload: { circuitId: id }
              }));
            openDuplicateModal(dayKey, [
              ...buildDuplicateItemsFromSelection(dayData, daySelection.exercise),
              ...stretchItems,
              ...circuitItems
            ]);
          };

          return (
            <Card key={dayKey} variant="sport" className="overflow-hidden !p-0 md:!p-0 prog-day-board">
              <CardHeader className="prog-day-header border-b border-transparent !px-4 md:!px-6">
                <CardTitle
                  className={`${typography.presets.h2} flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between w-full`}
                >
                  {editingDayHeaderKey === dayKey ? (
                    <div className="w-full space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-white shrink-0">{PROGRAM_DAY_LABELS[dayKey]}</span>
                        <span className="text-slate-500">—</span>
                        <input
                          type="text"
                          value={dayHeaderDraft.name}
                          onChange={(e) => setDayHeaderDraft((d) => ({ ...d, name: e.target.value }))}
                          className="min-w-[8rem] flex-1 rounded-lg border border-[#0F4C5C]/50 bg-black px-3 py-2 text-sm text-teal-50 placeholder:text-teal-800"
                          placeholder="Titre du jour (ex. Biceps / Pectoraux)"
                        />
                      </div>
                      <div className="flex flex-col sm:flex-row gap-2 sm:items-center text-sm">
                        <input
                          type="text"
                          value={dayHeaderDraft.duration}
                          onChange={(e) => setDayHeaderDraft((d) => ({ ...d, duration: e.target.value }))}
                          className="rounded-lg border border-[#0F4C5C]/50 bg-black px-3 py-2 text-teal-100 sm:max-w-[10rem]"
                          placeholder="Durée (ex. 45-55 min)"
                        />
                        <span className="hidden sm:inline text-slate-500">•</span>
                        <input
                          type="text"
                          value={dayHeaderDraft.focus}
                          onChange={(e) => setDayHeaderDraft((d) => ({ ...d, focus: e.target.value }))}
                          className="flex-1 rounded-lg border border-[#0F4C5C]/50 bg-black px-3 py-2 text-teal-100"
                          placeholder="Sous-titre / zones (ex. Biceps, pecs, haut du torse)"
                        />
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          onClick={() => handleSaveDayHeader(dayKey)}
                          className="inline-flex items-center gap-1.5 bg-teal-600/30 text-teal-100 border border-teal-500/40 hover:bg-teal-600/40"
                        >
                          <Save size={14} />
                          Enregistrer
                        </Button>
                        <Button
                          type="button"
                          onClick={handleCancelDayHeader}
                          className="inline-flex items-center gap-1.5 border border-[#0F4C5C]/50 bg-black text-teal-100"
                        >
                          <X size={14} />
                          Annuler
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="prog-day-head w-full">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h2 className="prog-day-title">{PROGRAM_DAY_LABELS[dayKey]}</h2>
                          <Button
                            type="button"
                            onClick={() => handleEditDayHeader(dayKey)}
                            className="p-1.5 h-auto shrink-0 bg-transparent hover:bg-slate-600/40 text-teal-400/90 hover:text-teal-200 border border-teal-500/35 rounded-lg"
                            title="Modifier le titre du jour"
                          >
                            <Edit3 size={16} />
                          </Button>
                        </div>
                        <div className="prog-tags">
                          {todayFocusTags(dayData.name || dayData.focus).map((tag) => (
                            <span key={tag} className="prog-tag is-green">
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="prog-day-meta">
                        {[dayData.duration, dayData.focus].filter(Boolean).join(' · ')}
                      </div>
                    </div>
                  )}
                </CardTitle>
              </CardHeader>
              
              <CardContent className="pt-6">
                <div className="mb-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={exerciseKeysForDay().length === 0}
                    onClick={() =>
                      writeDaySelection([
                        ...exerciseKeysForDay(),
                        ...daySelection.stretch,
                        ...daySelection.circuit
                      ])
                    }
                    className="inline-flex items-center rounded-lg border border-[#0F4C5C]/55 bg-black px-3 py-1.5 text-xs font-medium text-teal-100 hover:border-[#0F5C45]/60 hover:bg-[#0F4C5C]/15 disabled:opacity-40"
                  >
                    Sélectionner tous les exercices
                  </button>
                  <button
                    type="button"
                    disabled={stretchKeysForDay().length === 0}
                    onClick={() =>
                      writeDaySelection([
                        ...daySelection.exercise,
                        ...stretchKeysForDay(),
                        ...daySelection.circuit
                      ])
                    }
                    className="inline-flex items-center rounded-lg border border-[#0F4C5C]/55 bg-black px-3 py-1.5 text-xs font-medium text-teal-100 hover:border-[#0F5C45]/60 hover:bg-[#0F4C5C]/15 disabled:opacity-40"
                  >
                    Sélectionner tous les étirements
                  </button>
                  <button
                    type="button"
                    disabled={
                      exerciseKeysForDay().length + stretchKeysForDay().length + circuitKeysForDay().length === 0
                    }
                    onClick={() =>
                      writeDaySelection([
                        ...exerciseKeysForDay(),
                        ...stretchKeysForDay(),
                        ...circuitKeysForDay()
                      ])
                    }
                    className="inline-flex items-center rounded-lg border border-teal-500/45 bg-teal-950/40 px-3 py-1.5 text-xs font-semibold text-teal-50 hover:bg-teal-900/50 disabled:opacity-40"
                  >
                    Tout sélectionner
                  </button>
                </div>
                <div className="prog-workspace">
                <aside className="prog-stretch-col">
                {/* Étirements — édition individuelle via picker banque */}
                <div className="mb-2">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="prog-section-label flex items-center gap-2">
                      Étirements
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        const slots = normalizeStretchSlots(dayData.etirements, dayKey);
                        const items = [];
                        STRETCH_MOMENTS.forEach((moment) => {
                          (slots[moment] || []).forEach((st, idx) => {
                            items.push({
                              id: `stretch_${moment}_${st.id || idx}`,
                              kind: 'stretch',
                              moment,
                              label: `${st?.name || 'Étirement'} (${moment})`,
                              payload: st
                            });
                          });
                        });
                        openDuplicateModal(dayKey, items);
                      }}
                      className="prog-stretch-dup inline-flex items-center gap-1.5 rounded-lg border border-[#0F4C5C]/55 bg-black px-3 py-1.5 text-xs font-medium text-teal-100 hover:border-[#0F5C45]/60 hover:bg-[#0F4C5C]/15"
                    >
                      <Copy size={14} />
                      Dupliquer vers d'autres jours
                    </button>
                  </div>
                  <div className="prog-stretch-panel">
                  <StretchSlotsEditor
                    stacked
                    dayKey={dayKey}
                    etirements={resolveEtirementsForDay(dayData.etirements, dayKey, workoutProgram)}
                    onChange={(newEtirements) => handleStretchSlotsChange(dayKey, newEtirements)}
                    isStretchSelected={(moment, id) =>
                      daySelection.stretch.includes(stretchSelectionKey(moment, id))
                    }
                    onToggleStretch={(moment, id, checked) =>
                      toggleDaySelectionKey(dayKey, stretchSelectionKey(moment, id), checked)
                    }
                  />
                  </div>
                </div>
                </aside>

                <div className="prog-day-main">
                {dayData.pliometrie?.items?.length > 0 && (
                  <PlyometricBlock pliometrie={dayData.pliometrie} />
                )}

                {dayData.drillsCourse?.items?.length > 0 && (
                  <RunningDrillsBlock drillsCourse={dayData.drillsCourse} />
                )}

                {/* Activités complémentaires */}
                {dayData.complementaryActivity && (
                  <div className="mb-8">
                    <h3 className={`${typography.presets.h3} mb-4 flex items-center gap-2`}>
                      <Sun size={20} className="text-green-400" />
                      Activité complémentaire
                    </h3>
                    <div className="bg-green-700/20 rounded-lg p-4 border border-green-600/30">
                      <div className="flex items-center gap-3 mb-2">
                        <h4 className="font-medium text-slate-200">{dayData.complementaryActivity.name}</h4>
                        <span className="bg-green-500/20 text-green-200 px-2 py-1 rounded text-xs">
                          {dayData.complementaryActivity.type}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm text-slate-300 mb-2">
                        <div>
                          <span className="text-slate-400">Durée:</span>
                          <div className="font-medium">{dayData.complementaryActivity.duration}</div>
                        </div>
                        <div>
                          <span className="text-slate-400">Intensité:</span>
                          <div className="font-medium capitalize">{dayData.complementaryActivity.intensity}</div>
                        </div>
                        {dayData.complementaryActivity.distance && (
                          <div>
                            <span className="text-slate-400">Distance:</span>
                            <div className="font-medium">{dayData.complementaryActivity.distance}</div>
                          </div>
                        )}
                      </div>
                      {dayData.complementaryActivity.notes && (
                        <div className="text-xs text-slate-400 italic mt-2">
                          {dayData.complementaryActivity.notes}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Exercices */}
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <h3 className="prog-section-label flex flex-wrap items-center gap-2">
                      Exercices ({visibleMainExercises.length})
                      {visibleMainExercises.length > 1 && (
                        <span className="text-[10px] font-normal normal-case tracking-normal text-slate-500">
                          · Glisser une carte sur une autre, ou choisir sa position
                        </span>
                      )}
                    </h3>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={openDayDuplicateSelection}
                        disabled={!daySelectedCount}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#0F4C5C]/55 bg-black px-3 py-1.5 text-xs font-medium text-teal-100 hover:border-[#0F5C45]/60 hover:bg-[#0F4C5C]/15 disabled:opacity-40"
                      >
                        <CheckSquare size={14} />
                        Dupliquer la sélection
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSelectedExercises(dayKey)}
                        disabled={!daySelectedCount}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-black px-3 py-1.5 text-xs font-medium text-red-200 hover:bg-red-950/35 disabled:opacity-40"
                      >
                        <Trash2 size={14} />
                        Supprimer la sélection
                      </button>
                      <button
                        type="button"
                        onClick={() => openExerciseBankPicker(dayKey)}
                        className="prog-link"
                      >
                        + Ajouter
                      </button>
                    </div>
                  </div>
                  {visibleMainExercises.length === 0 && (
                    <p className="text-sm text-slate-500 mb-3">Aucun exercice pour ce jour — utilisez « Ajouter un exercice ».</p>
                  )}
                  {visibleMainExercises.length > 0 && (
                    <div className="prog-ex-grid">
                      {visibleMainExercises.map((exercise, index) => {
                        const isEditing =
                          editingExercise?.dayKey === dayKey &&
                          editingExercise?.exerciseId === exercise.id &&
                          !editingExercise?.variantKey;
                        const mainAnchorId = getProgramExerciseAnchorId(dayKey, null, exercise.id);
                        const visualGroup = todayExerciseVisualGroup(exercise);
                        const cat = resolveProgramExerciseCategory(exercise);
                        const lvl = intensityLevel(exercise.intensity);
                        const dotsOn = lvl === 'heavy' ? 3 : lvl === 'moderate' ? 2 : 1;
                        const isSelected = isExerciseSelected(
                          daySelectedKeys,
                          PROGRAM_EXERCISE_SLOTS.MAIN,
                          exercise.id
                        );

                        return (
                          <div
                            key={exercise.id}
                            id={mainAnchorId}
                            data-prog-ex-day={dayKey}
                            data-prog-ex-id={String(exercise.id)}
                            data-prog-ex-name={String(exercise.name || '')}
                            data-prog-ex-series={String(exercise.series || '')}
                            data-prog-ex-index={index}
                            data-today-group={visualGroup}
                            className={`prog-ex-card ${isEditing ? 'is-editing' : ''} ${
                              flashExerciseAnchorId === mainAnchorId
                                ? 'ring-2 ring-cyan-400/90 ring-offset-2 ring-offset-black'
                                : ''
                            } ${isSelected ? 'ring-1 ring-teal-500/45' : ''}`}
                          >
                            {isEditing ? (
                              renderExerciseEditor()
                            ) : (
                              <>
                                <div className="flex items-start gap-2">
                                  <ProgramExerciseGif exercise={exercise} />
                                  <button
                                    type="button"
                                    className="inline-flex touch-none items-center justify-center rounded p-1 text-slate-500 hover:text-teal-300 cursor-grab active:cursor-grabbing shrink-0"
                                    title="Glisser sur une autre carte pour la remplacer de place"
                                    aria-label="Glisser pour réordonner"
                                    onPointerDown={(event) => beginMainExerciseDrag(dayKey, index, event)}
                                  >
                                    <GripVertical size={14} />
                                  </button>
                                            <ProgramExerciseSelectCheckbox
                                              checked={isSelected}
                                              label={exercise.name}
                                              onChange={(checked) =>
                                                toggleExerciseSelection(
                                                  dayKey,
                                                  PROGRAM_EXERCISE_SLOTS.MAIN,
                                                  exercise.id,
                                                  checked
                                                )
                                              }
                                            />
                                            <div className="min-w-0 flex-1">
                                              <h4 className="font-semibold text-[14.5px] leading-snug flex items-start gap-2">
                                                <select
                                                  aria-label={`Position de ${exercise.name}`}
                                                  className="prog-ex-pos"
                                                  value={String(index + 1)}
                                                  onChange={(event) =>
                                                    handleReorderMainExercises(dayKey, {
                                                      source: { index },
                                                      destination: { index: Number(event.target.value) - 1 }
                                                    })
                                                  }
                                                >
                                                  {visibleMainExercises.map((_, position) => (
                                                    <option key={position} value={String(position + 1)}>
                                                      {position + 1}
                                                    </option>
                                                  ))}
                                                </select>
                                                <span className="min-w-0">{exercise.name}</span>
                                              </h4>
                                              <div className="mt-1.5 flex flex-wrap gap-1.5">
                                                <span className={categoryChipClass(cat)}>
                                                  {getCategoryLabel(cat)}
                                                </span>
                                                {exercise.type &&
                                                  exercise.type !== 'standard' &&
                                                  !String(exercise.type).includes('circuit_abdos') && (
                                                  <span className="prog-chip">{exercise.type}</span>
                                                )}
                                              </div>
                                            </div>
                                          </div>
                                          {resolveProgramExerciseCategory(exercise) === 'cardio' && exercise.meta && (
                                            <p className="text-xs text-cyan-300/90 mt-2">
                                              {exercise.cardioKind === 'running' &&
                                                RUNNING_SUBTYPES.find((s) => s.id === exercise.programSubType)?.label}
                                              {exercise.cardioKind === 'running' &&
                                                exercise.meta.distanceKm != null &&
                                                ` · ${exercise.meta.distanceKm} km`}
                                              {exercise.meta?.durationMin != null && ` · ${exercise.meta.durationMin} min`}
                                              {exercise.cardioKind === 'jump_rope' &&
                                                exercise.meta?.jumpRopeMode === 'reps' &&
                                                exercise.meta?.jumpCount != null &&
                                                ` · ${exercise.meta.jumpCount} sauts`}
                                              {exercise.cardioKind === 'jump_rope' &&
                                                (exercise.meta?.jumpRopeMode === 'time' || !exercise.meta?.jumpRopeMode) &&
                                                exercise.meta?.jumpRopeDurationMin != null &&
                                                ` · ${exercise.meta.jumpRopeDurationMin} min`}
                                            </p>
                                          )}
                                          <div className="prog-ex-stats">
                                            <span>{compactSetsReps(exercise)}</span>
                                            <span>{exercise.rest}s</span>
                                            <span>{exercise.materiel || '—'}</span>
                                          </div>
                                          <div className="prog-intensity">
                                            <span>{exercise.intensity || 'Moderate'}</span>
                                            <span className="prog-dots" aria-hidden>
                                              {[0, 1, 2].map((i) => (
                                                <i key={i} className={i < dotsOn ? `on ${lvl}` : ''} />
                                              ))}
                                            </span>
                                          </div>
                                          {resolveProgramExerciseNotes(exercise) && (
                                            <div className="text-xs text-slate-400 italic mt-2">
                                              {resolveProgramExerciseNotes(exercise)}
                                            </div>
                                          )}
                                          <div className="prog-ex-foot">
                                            <button
                                              type="button"
                                              className="prog-edit"
                                              onClick={() => handleEditExercise(dayKey, exercise.id)}
                                            >
                                              <Edit3 size={14} />
                                              Modifier
                                            </button>
                                            <button
                                              type="button"
                                              className="prog-icon-btn"
                                              onClick={() =>
                                                openDuplicateModal(dayKey, [
                                                  buildSingleDuplicateItem(exercise, PROGRAM_EXERCISE_SLOTS.MAIN)
                                                ])
                                              }
                                              title="Dupliquer vers d'autres jours"
                                            >
                                              <Copy size={14} />
                                            </button>
                                            <button
                                              type="button"
                                              className="prog-icon-btn danger"
                                              onClick={() => {
                                                if (window.confirm(DELETE_EXO_CONFIRM)) {
                                                  handleDeleteExerciseFromProgram(dayKey, exercise.id);
                                                }
                                              }}
                                              title="Supprimer du programme"
                                            >
                                              <Trash2 size={14} />
                                            </button>
                                          </div>
                              </>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                  {daySelectedCount > 0 && (
                    <div className="mt-3 flex items-center justify-between rounded-lg border border-[#0F4C5C]/45 bg-black/60 px-3 py-2 text-xs">
                      <span className="text-teal-200">
                        {daySelectedCount} sélectionné(s)
                      </span>
                      <button
                        type="button"
                        onClick={() => clearExerciseSelectionForDay(dayKey)}
                        className="text-slate-300 hover:text-white"
                      >
                        Vider la sélection
                      </button>
                    </div>
                  )}
                </div>

                {/* Circuits assignés à ce jour */}
                <div className="mt-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                    <h3 className={`${typography.presets.h3} flex items-center gap-2 text-teal-50`}>
                      <Repeat size={20} className="text-teal-400" />
                      Circuits ({getCircuitIdsForDay(program, dayKey).length})
                    </h3>
                    <button
                      type="button"
                      onClick={() => openCircuitEditorForDay(dayKey)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#0F4C5C]/55 bg-black px-3 py-1.5 text-xs font-medium text-teal-100 hover:border-[#0F5C45]/60 hover:bg-[#0F4C5C]/15"
                    >
                      <Plus size={14} />
                      Ajouter un circuit
                    </button>
                  </div>
                  {getCircuitIdsForDay(program, dayKey).length === 0 ? (
                    <p className="text-sm text-slate-500 mb-2">
                      Aucun circuit pour ce jour. Créez-en un (ex. « Circuit core 3 tours ») pour le voir apparaître dans « Aujourd'hui ».
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {getCircuitIdsForDay(program, dayKey).map((cid) => {
                        const def = circuitDefinitions[cid];
                        if (!def) {
                          return (
                            <div
                              key={cid}
                              className="rounded-lg border border-amber-700/40 bg-amber-900/20 px-3 py-2 text-xs text-amber-200"
                            >
                              Circuit introuvable (id: {cid}) — il a peut-être été supprimé.
                              <button
                                type="button"
                                onClick={() => handleRemoveCircuitFromDay(dayKey, cid)}
                                className="ml-2 underline hover:text-amber-100"
                              >
                                retirer
                              </button>
                            </div>
                          );
                        }
                        return (
                          <div
                            key={cid}
                            className="rounded-lg border border-[#0F4C5C]/50 bg-black p-3"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <ProgramExerciseSelectCheckbox
                                checked={daySelection.circuit.includes(circuitSelectionKey(cid))}
                                label={def.name}
                                onChange={(checked) =>
                                  toggleDaySelectionKey(dayKey, circuitSelectionKey(cid), checked)
                                }
                              />
                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-semibold text-slate-100">
                                  <Layers size={14} className="mr-1 inline text-teal-400" />
                                  {def.name}
                                </p>
                                <p className="mt-0.5 text-xs text-slate-400">
                                  {def.targetRounds} tours · {(def.items || []).length} exos
                                  {def.restBetweenRoundsSec ? ` · repos ${def.restBetweenRoundsSec}s` : ''}
                                </p>
                                {(def.items || []).length > 0 && (
                                  <ul className="mt-2 grid grid-cols-1 gap-x-4 gap-y-1 text-[11px] text-slate-300 sm:grid-cols-2">
                                    {def.items.map((it, i) => (
                                      <li key={it.slotId} className="truncate">
                                        <span className="text-teal-300">{i + 1}.</span> {it.exerciseName}
                                        <span className="text-slate-500">
                                          {' — '}
                                          {it.mode === 'duration'
                                            ? `${it.targetDurationSec}s`
                                            : `${it.targetReps} reps`}
                                        </span>
                                      </li>
                                    ))}
                                  </ul>
                                )}
                                {(def.primaryMuscles || []).length > 0 && (
                                  <div className="mt-2 flex flex-wrap gap-1">
                                    {def.primaryMuscles.map((m) => (
                                      <span
                                        key={m}
                                        className="rounded-full border border-teal-700/40 bg-teal-900/20 px-1.5 py-0.5 text-[10px] text-teal-200"
                                      >
                                        {m}
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                              <div className="flex shrink-0 items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => openCircuitEditorForDay(dayKey, def)}
                                  className="rounded px-2 py-1 text-xs text-teal-200 hover:bg-[#0F4C5C]/15"
                                >
                                  Modifier
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveCircuitFromDay(dayKey, cid)}
                                  className="rounded px-2 py-1 text-xs text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                                  title="Retirer ce circuit du jour (sans le supprimer)"
                                >
                                  Retirer
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteCircuitDefinition(cid)}
                                  className="rounded p-1 text-red-300 hover:bg-red-900/40"
                                  title="Supprimer définitivement le circuit"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Variantes Salle */}
                {weekAlternationEnabled && dayData.salleVariants && (
                  <div className="mt-6">
                    <h3 className={`${typography.presets.h3} mb-4 flex items-center gap-2`}>
                      <Dumbbell size={20} className="text-teal-400" />
                      Variantes Salle
                    </h3>
                    
                    {/* Semaine A */}
                    <div className="mb-6">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <h4 className="flex items-center gap-2 text-lg font-semibold text-teal-100">
                          <span className="rounded bg-[#0F5C45]/25 px-2 py-1 text-sm text-teal-50 ring-1 ring-[#0F4C5C]/50">
                            Semaine A
                          </span>
                          {dayData.salleVariants.semaineA?.name}
                        </h4>
                        <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={openDayDuplicateSelection}
                          disabled={!daySelectedCount}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#0F4C5C]/55 bg-black px-2 py-1 text-xs text-teal-100 hover:border-[#0F5C45]/60 hover:bg-[#0F4C5C]/15 disabled:opacity-40"
                        >
                          <CheckSquare size={12} /> Dupliquer la sélection
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSelectedExercises(dayKey)}
                          disabled={!daySelectedCount}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-500/40 bg-black px-2 py-1 text-xs text-red-200 hover:bg-red-950/35 disabled:opacity-40"
                        >
                          <Trash2 size={12} /> Supprimer la sélection
                        </button>
                        <button
                          type="button"
                          onClick={() => openExerciseBankPicker(dayKey, 'semaineA')}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#0F4C5C]/55 bg-black px-2 py-1 text-xs text-teal-100 hover:border-[#0F5C45]/60 hover:bg-[#0F4C5C]/15"
                        >
                          <Plus size={12} /> Ajouter
                        </button>
                        </div>
                      </div>
                      <div className="space-y-3">
                        {semaineAExercises.length > 1 && (
                          <p className="text-[10px] text-slate-500">Glisser ↕ pour réordonner</p>
                        )}
                        <DragDropContext onDragEnd={(result) => handleReorderVariantExercises(dayKey, 'semaineA', result)}>
                          <Droppable droppableId={`program-exercises-${dayKey}-semaineA`}>
                            {(dropProvided) => (
                              <div ref={dropProvided.innerRef} {...dropProvided.droppableProps} className="space-y-3">
                                {semaineAExercises.map((exercise, index) => {
                          const isEditingVar =
                            editingExercise?.dayKey === dayKey &&
                            editingExercise?.exerciseId === exercise.id &&
                            editingExercise?.variantKey === 'semaineA';
                          const varAAnchorId = getProgramExerciseAnchorId(dayKey, 'semaineA', exercise.id);
                          const isSelectedVarA = isExerciseSelected(
                            daySelectedKeys,
                            PROGRAM_EXERCISE_SLOTS.SEMAINE_A,
                            exercise.id
                          );
                          return (
                            <Draggable
                              key={exercise.id}
                              draggableId={`program-exercises-${dayKey}-semaineA-${exercise.id}`}
                              index={index}
                              isDragDisabled={isEditingVar}
                            >
                              {(dragProvided, dragSnapshot) => (
                            <div
                              ref={dragProvided.innerRef}
                              {...dragProvided.draggableProps}
                              id={varAAnchorId}
                              data-today-group={todayExerciseVisualGroup(exercise)}
                              className={`prog-ex-card ${
                                flashExerciseAnchorId === varAAnchorId
                                  ? 'ring-2 ring-cyan-400/90 ring-offset-2 ring-offset-black'
                                  : ''
                              } ${isSelectedVarA ? 'ring-1 ring-teal-500/45' : ''} ${dragSnapshot.isDragging ? 'ring-2 ring-teal-400/50 shadow-lg shadow-black/60' : ''}`}
                            >
                              {isEditingVar ? (
                                renderExerciseEditor()
                              ) : (
                                <>
                                  <div className="flex items-start justify-between gap-2 mb-2">
                                    <div className="flex items-center gap-3 flex-wrap">
                                      <ProgramExerciseGif exercise={exercise} />
                                      <button
                                        type="button"
                                        {...dragProvided.dragHandleProps}
                                        className="inline-flex touch-none items-center justify-center rounded border border-[#0F4C5C]/40 p-1 text-slate-500 hover:border-teal-500/50 hover:text-teal-300 cursor-grab active:cursor-grabbing"
                                        title="Glisser pour réordonner"
                                        aria-label="Glisser pour réordonner"
                                      >
                                        <GripVertical size={14} />
                                      </button>
                                      <ProgramExerciseSelectCheckbox
                                        checked={isSelectedVarA}
                                        label={exercise.name}
                                        onChange={(checked) =>
                                          toggleExerciseSelection(
                                            dayKey,
                                            PROGRAM_EXERCISE_SLOTS.SEMAINE_A,
                                            exercise.id,
                                            checked
                                          )
                                        }
                                      />
                                      <select
                                        className="prog-ex-pos"
                                        aria-label={`Position de ${exercise.name}`}
                                        value={String(index + 1)}
                                        onChange={(event) =>
                                          handleReorderVariantExercises(dayKey, 'semaineA', {
                                            source: { index },
                                            destination: { index: Number(event.target.value) - 1 }
                                          })
                                        }
                                      >
                                        {semaineAExercises.map((_, position) => (
                                          <option key={position} value={String(position + 1)}>
                                            {position + 1}
                                          </option>
                                        ))}
                                      </select>
                                      <h5 className="font-medium text-slate-200">{exercise.name}</h5>
                                      <span className="text-xs text-slate-400">
                                        {getCategoryLabel(resolveProgramExerciseCategory(exercise))}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() => handleEditVariantExercise(dayKey, 'semaineA', exercise.id)}
                                        className="p-1.5 text-slate-400 hover:text-white"
                                      >
                                        <Edit3 size={14} />
                                      </button>
                                      <button
                                        type="button"
                                        className="p-1.5 text-slate-400 hover:text-white"
                                        onClick={() =>
                                          openDuplicateModal(dayKey, [
                                            buildSingleDuplicateItem(exercise, PROGRAM_EXERCISE_SLOTS.SEMAINE_A)
                                          ])
                                        }
                                        title="Dupliquer vers d'autres jours (semaine A)"
                                      >
                                        <Copy size={14} />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          if (window.confirm(DELETE_EXO_CONFIRM)) {
                                            handleDeleteVariantExercise(dayKey, 'semaineA', exercise.id);
                                          }
                                        }}
                                        className="text-xs text-red-300 hover:text-red-100 flex items-center gap-1"
                                      >
                                        <Trash2 size={12} /> Supprimer
                                      </button>
                                    </div>
                                  </div>
                                  <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-sm text-slate-300 mb-2">
                                    <PrescriptionDisplayGrid exercise={exercise} />
                                    <div>
                                      <span className="text-slate-400">Repos:</span>
                                      <div className="font-medium">{exercise.rest}s</div>
                                    </div>
                                    <div>
                                      <span className="text-slate-400">Intensité:</span>
                                      <div className="font-medium capitalize">{exercise.intensity}</div>
                                    </div>
                                    <div>
                                      <span className="text-slate-400">Matériel:</span>
                                      <div className="font-medium">{exercise.materiel}</div>
                                    </div>
                                  </div>
                                  {resolveProgramExerciseNotes(exercise) && (
                                    <div className="text-xs text-slate-400 italic mt-2">{resolveProgramExerciseNotes(exercise)}</div>
                                  )}
                                </>
                              )}
                            </div>
                              )}
                            </Draggable>
                          );
                        })}
                                {dropProvided.placeholder}
                              </div>
                            )}
                          </Droppable>
                        </DragDropContext>
                      </div>
                    </div>

                    {/* Semaine B */}
                    {dayData.salleVariants.semaineB ? (
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <h4 className="flex items-center gap-2 text-lg font-semibold text-teal-100">
                          <span className="rounded bg-[#0F5C45]/25 px-2 py-1 text-sm text-teal-50 ring-1 ring-[#0F4C5C]/50">
                            Semaine B
                          </span>
                          {dayData.salleVariants.semaineB.name}
                        </h4>
                        <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={openDayDuplicateSelection}
                          disabled={!daySelectedCount}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#0F4C5C]/55 bg-black px-2 py-1 text-xs text-teal-100 hover:border-[#0F5C45]/60 hover:bg-[#0F4C5C]/15 disabled:opacity-40"
                        >
                          <CheckSquare size={12} /> Dupliquer la sélection
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSelectedExercises(dayKey)}
                          disabled={!daySelectedCount}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-500/40 bg-black px-2 py-1 text-xs text-red-200 hover:bg-red-950/35 disabled:opacity-40"
                        >
                          <Trash2 size={12} /> Supprimer la sélection
                        </button>
                        <button
                          type="button"
                          onClick={() => openExerciseBankPicker(dayKey, 'semaineB')}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#0F4C5C]/55 bg-black px-2 py-1 text-xs text-teal-100 hover:border-[#0F5C45]/60 hover:bg-[#0F4C5C]/15"
                        >
                          <Plus size={12} /> Ajouter
                        </button>
                        <button
                          type="button"
                          onClick={() => handleClearWeekBExercisesForDay(dayKey)}
                          className="inline-flex items-center gap-1 rounded-lg border border-amber-500/35 bg-black px-2 py-1 text-xs text-amber-200 hover:bg-amber-950/30"
                        >
                          {tProgram('program.weekB.clearDay', 'Vider les exos')}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveWeekBVariantForDay(dayKey)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-500/35 bg-black px-2 py-1 text-xs text-red-300 hover:bg-red-950/30"
                        >
                          <Trash2 size={12} />
                          {tProgram('program.weekB.removeDay', 'Retirer B')}
                        </button>
                        </div>
                      </div>
                      <div className="space-y-3">
                        {semaineBExercises.length > 1 && (
                          <p className="text-[10px] text-slate-500">Glisser ↕ pour réordonner</p>
                        )}
                        <DragDropContext onDragEnd={(result) => handleReorderVariantExercises(dayKey, 'semaineB', result)}>
                          <Droppable droppableId={`program-exercises-${dayKey}-semaineB`}>
                            {(dropProvided) => (
                              <div ref={dropProvided.innerRef} {...dropProvided.droppableProps} className="space-y-3">
                                {semaineBExercises.map((exercise, index) => {
                          const isEditingVar =
                            editingExercise?.dayKey === dayKey &&
                            editingExercise?.exerciseId === exercise.id &&
                            editingExercise?.variantKey === 'semaineB';
                          const varBAnchorId = getProgramExerciseAnchorId(dayKey, 'semaineB', exercise.id);
                          const isSelectedVarB = isExerciseSelected(
                            daySelectedKeys,
                            PROGRAM_EXERCISE_SLOTS.SEMAINE_B,
                            exercise.id
                          );
                          return (
                            <Draggable
                              key={exercise.id}
                              draggableId={`program-exercises-${dayKey}-semaineB-${exercise.id}`}
                              index={index}
                              isDragDisabled={isEditingVar}
                            >
                              {(dragProvided, dragSnapshot) => (
                            <div
                              ref={dragProvided.innerRef}
                              {...dragProvided.draggableProps}
                              id={varBAnchorId}
                              data-today-group={todayExerciseVisualGroup(exercise)}
                              className={`prog-ex-card ${
                                flashExerciseAnchorId === varBAnchorId
                                  ? 'ring-2 ring-cyan-400/90 ring-offset-2 ring-offset-black'
                                  : ''
                              } ${isSelectedVarB ? 'ring-1 ring-teal-500/45' : ''} ${dragSnapshot.isDragging ? 'ring-2 ring-teal-400/50 shadow-lg shadow-black/60' : ''}`}
                            >
                              {isEditingVar ? (
                                renderExerciseEditor()
                              ) : (
                                <>
                                  <div className="flex items-start justify-between gap-2 mb-2">
                                    <div className="flex items-center gap-3 flex-wrap">
                                      <ProgramExerciseGif exercise={exercise} />
                                      <button
                                        type="button"
                                        {...dragProvided.dragHandleProps}
                                        className="inline-flex touch-none items-center justify-center rounded border border-[#0F4C5C]/40 p-1 text-slate-500 hover:border-teal-500/50 hover:text-teal-300 cursor-grab active:cursor-grabbing"
                                        title="Glisser pour réordonner"
                                        aria-label="Glisser pour réordonner"
                                      >
                                        <GripVertical size={14} />
                                      </button>
                                      <ProgramExerciseSelectCheckbox
                                        checked={isSelectedVarB}
                                        label={exercise.name}
                                        onChange={(checked) =>
                                          toggleExerciseSelection(
                                            dayKey,
                                            PROGRAM_EXERCISE_SLOTS.SEMAINE_B,
                                            exercise.id,
                                            checked
                                          )
                                        }
                                      />
                                      <select
                                        className="prog-ex-pos"
                                        aria-label={`Position de ${exercise.name}`}
                                        value={String(index + 1)}
                                        onChange={(event) =>
                                          handleReorderVariantExercises(dayKey, 'semaineB', {
                                            source: { index },
                                            destination: { index: Number(event.target.value) - 1 }
                                          })
                                        }
                                      >
                                        {semaineBExercises.map((_, position) => (
                                          <option key={position} value={String(position + 1)}>
                                            {position + 1}
                                          </option>
                                        ))}
                                      </select>
                                      <h5 className="font-medium text-slate-200">{exercise.name}</h5>
                                      <span className="text-xs text-slate-400">
                                        {getCategoryLabel(resolveProgramExerciseCategory(exercise))}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() => handleEditVariantExercise(dayKey, 'semaineB', exercise.id)}
                                        className="p-1.5 text-slate-400 hover:text-white"
                                      >
                                        <Edit3 size={14} />
                                      </button>
                                      <button
                                        type="button"
                                        className="p-1.5 text-slate-400 hover:text-white"
                                        onClick={() =>
                                          openDuplicateModal(dayKey, [
                                            buildSingleDuplicateItem(exercise, PROGRAM_EXERCISE_SLOTS.SEMAINE_B)
                                          ])
                                        }
                                        title="Dupliquer vers d'autres jours (semaine B)"
                                      >
                                        <Copy size={14} />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          if (window.confirm(DELETE_EXO_CONFIRM)) {
                                            handleDeleteVariantExercise(dayKey, 'semaineB', exercise.id);
                                          }
                                        }}
                                        className="text-xs text-red-300 hover:text-red-100 flex items-center gap-1"
                                      >
                                        <Trash2 size={12} /> Supprimer
                                      </button>
                                    </div>
                                  </div>
                                  <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-sm text-slate-300 mb-2">
                                    <PrescriptionDisplayGrid exercise={exercise} />
                                    <div>
                                      <span className="text-slate-400">Repos:</span>
                                      <div className="font-medium">{exercise.rest}s</div>
                                    </div>
                                    <div>
                                      <span className="text-slate-400">Intensité:</span>
                                      <div className="font-medium capitalize">{exercise.intensity}</div>
                                    </div>
                                    <div>
                                      <span className="text-slate-400">Matériel:</span>
                                      <div className="font-medium">{exercise.materiel}</div>
                                    </div>
                                  </div>
                                  {resolveProgramExerciseNotes(exercise) && (
                                    <div className="text-xs text-slate-400 italic mt-2">{resolveProgramExerciseNotes(exercise)}</div>
                                  )}
                                </>
                              )}
                            </div>
                              )}
                            </Draggable>
                          );
                        })}
                                {dropProvided.placeholder}
                              </div>
                            )}
                          </Droppable>
                        </DragDropContext>
                      </div>
                    </div>
                    ) : null}
                    {daySelectedCount > 0 && (
                      <div className="mt-3 flex items-center justify-between rounded-lg border border-[#0F4C5C]/45 bg-black/60 px-3 py-2 text-xs">
                        <span className="text-teal-200">
                          {daySelectedCount} sélectionné(s) (exercices, étirements, circuits)
                        </span>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={openDayDuplicateSelection}
                            className="text-teal-200 hover:text-white"
                          >
                            Dupliquer
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteSelectedExercises(dayKey)}
                            className="text-red-300 hover:text-red-100"
                          >
                            Supprimer
                          </button>
                          <button
                            type="button"
                            onClick={() => clearExerciseSelectionForDay(dayKey)}
                            className="text-slate-300 hover:text-white"
                          >
                            Vider
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Notes du jour */}
                {dayData.notes && (
                  <div className="mt-6 p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
                    <h4 className="font-medium text-yellow-200 mb-2">Notes importantes</h4>
                    <p className="text-sm text-yellow-100">{dayData.notes}</p>
                  </div>
                )}
                </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {duplicateModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
          <div className="w-full max-w-2xl overflow-hidden rounded-xl border border-[#0F4C5C]/70 bg-[#050A12]">
            <div className="border-b border-[#0F4C5C]/55 p-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">
                Dupliquer vers d'autres jours
              </h3>
              <button
                type="button"
                onClick={closeDuplicateModal}
                className="rounded border border-[#0F4C5C]/55 px-2 py-1 text-xs text-slate-300 hover:text-white"
              >
                Fermer
              </button>
            </div>
            <div className="p-4 space-y-4">
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-400 mb-2">Éléments à dupliquer</p>
                <div className="max-h-48 overflow-y-auto rounded border border-[#0F4C5C]/40">
                  {(duplicateModal.items || []).map((item) => {
                    const checked = (duplicateModal.selectedItemIds || []).includes(item.id);
                    return (
                      <label key={item.id} className="flex items-center gap-2 border-b border-[#0F4C5C]/20 px-3 py-2 text-sm text-slate-200">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => toggleDuplicateItem(item.id, e.target.checked)}
                          className="accent-teal-500"
                        />
                        <span>{item.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-400 mb-2">Jours cibles</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {PROGRAM_WEEK_DAYS.filter((d) => d !== duplicateModal.sourceDayKey).map((d) => {
                    const checked = (duplicateModal.targetDayKeys || []).includes(d);
                    return (
                      <label key={d} className="flex items-center gap-2 rounded border border-[#0F4C5C]/45 bg-black px-2 py-2 text-xs text-slate-200">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => toggleDuplicateTargetDay(d, e.target.checked)}
                          className="accent-teal-500"
                        />
                        <span>{REST_DAY_LABELS[d]}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
            <div className="border-t border-[#0F4C5C]/55 p-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={closeDuplicateModal}
                className="rounded border border-[#0F4C5C]/55 bg-black px-3 py-2 text-sm text-slate-300 hover:text-white"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={runDuplicateItems}
                disabled={(duplicateModal.selectedItemIds || []).length === 0 || (duplicateModal.targetDayKeys || []).length === 0}
                className="rounded border border-[#0F5C45]/55 bg-[#0F5C45]/30 px-3 py-2 text-sm text-white disabled:opacity-40"
              >
                Dupliquer
              </button>
            </div>
          </div>
        </div>
      )}

      {showExerciseBankPicker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-lg border border-[#0F4C5C]/70 bg-[#050A12]">
            <div className="border-b border-[#0F4C5C]/55 p-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">Ajouter depuis la banque d’exercices</h3>
              <button
                type="button"
                onClick={() => setShowExerciseBankPicker(false)}
                className="rounded border border-[#0F4C5C]/55 px-2 py-1 text-xs text-slate-300 hover:text-white"
              >
                Fermer
              </button>
            </div>
            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
              <input
                type="search"
                value={pickerQuery}
                onChange={(e) => setPickerQuery(e.target.value)}
                placeholder="Rechercher un exercice (nom, catégorie, matériel...)"
                className="w-full rounded-lg border border-[#0F4C5C]/55 bg-black px-3 py-2 text-sm text-white"
              />
              <div className="max-h-80 overflow-y-auto rounded border border-[#0F4C5C]/45">
                {filteredExerciseBankRows.slice(0, 60).map((row) => (
                  <button
                    key={row.key}
                    type="button"
                    onClick={() => {
                      setPickerSelectedKey(row.key);
                      const dbEx = exerciseDatabase[row.key];
                      const p = defaultEditorPrescriptionForExercise({
                        name: dbEx?.name || row.name
                      });
                      setPickerVolumeMode(p.volumeMode);
                      setPickerSets(String(p.setCount));
                      if (p.volumeMode === 'minutes') {
                        setPickerMinutes(String(p.repsMin));
                      } else if (p.volumeMode === 'seconds') {
                        setPickerSeconds(String(p.repsMin));
                      } else {
                        setPickerReps(String(p.repsMin));
                      }
                    }}
                    className={`flex w-full items-center gap-3 border-b border-[#0F4C5C]/20 px-3 py-2 text-left text-sm ${
                      pickerSelectedKey === row.key ? 'bg-[#0F5C45]/25 text-white' : 'text-slate-300 hover:bg-[#0F4C5C]/15'
                    }`}
                  >
                    <PickerExerciseThumb databaseKey={row.key} name={row.name} />
                    <div className="min-w-0">
                      <div className="font-medium">{row.name}</div>
                      <div className="text-xs text-slate-400">{[row.category, row.equipment].filter(Boolean).join(' · ')}</div>
                    </div>
                  </button>
                ))}
              </div>
              {pickerSelectedKey && exerciseDatabase[pickerSelectedKey] ? (
                <div className="sticky top-0 z-10 flex items-center gap-4 rounded-lg border border-[#0F5C45]/45 bg-[#07140f] p-3">
                  <PickerExerciseThumb
                    databaseKey={pickerSelectedKey}
                    name={exerciseDatabase[pickerSelectedKey].name || pickerSelectedKey}
                    prominent
                  />
                  <div className="min-w-0">
                    <p className="text-[11px] uppercase tracking-wide text-teal-300/80">Exercice choisi</p>
                    <p className="font-semibold text-white">
                      {exerciseDatabase[pickerSelectedKey].name || pickerSelectedKey}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      {[
                        exerciseDatabase[pickerSelectedKey].category,
                        exerciseDatabase[pickerSelectedKey].equipment
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                </div>
              ) : null}

              {(() => {
                const day = program?.schedule?.[pickerContext.dayKey];
                const hasSalleVariants =
                  weekAlternationEnabled && Boolean(day?.salleVariants?.semaineA || day?.salleVariants?.semaineB);
                if (!hasSalleVariants) return null;

                return (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <label className="text-xs text-slate-400">
                      Variante cible
                      <select
                        value={pickerTargetVariant}
                        onChange={(e) => setPickerTargetVariant(e.target.value)}
                        className="mt-1 w-full rounded border border-[#0F4C5C]/55 bg-black px-2 py-2 text-sm text-white"
                      >
                        <option value={PICKER_TARGET_VARIANTS.MAIN}>Séance principale (street/maison)</option>
                        <option value={PICKER_TARGET_VARIANTS.SALLE}>Variante salle</option>
                        <option value={PICKER_TARGET_VARIANTS.ALL}>Toutes les variantes + principale</option>
                      </select>
                    </label>
                    {(pickerTargetVariant === PICKER_TARGET_VARIANTS.SALLE ||
                      pickerTargetVariant === PICKER_TARGET_VARIANTS.ALL) && (
                      <label className="text-xs text-slate-400">
                        Semaine cible
                        <select
                          value={pickerTargetWeek}
                          onChange={(e) => setPickerTargetWeek(e.target.value)}
                          className="mt-1 w-full rounded border border-[#0F4C5C]/55 bg-black px-2 py-2 text-sm text-white"
                        >
                          <option value={PICKER_TARGET_WEEKS.A}>Semaine A</option>
                          <option value={PICKER_TARGET_WEEKS.B}>Semaine B</option>
                          <option value={PICKER_TARGET_WEEKS.ALL}>Toutes les semaines</option>
                        </select>
                      </label>
                    )}
                  </div>
                );
              })()}

              {pickerIsFractionne ? (
                <div className="rounded-lg border border-amber-500/35 bg-amber-950/20 p-3 space-y-3">
                  <p className="text-xs font-semibold text-amber-200">Structure du fractionné</p>
                  <p className="text-[11px] text-amber-100/70">
                    L’XP comparera cette structure aux tours Garmin (effort / récup) et à tes meilleures séances
                    fractionné passées.
                  </p>
                  <div className="grid grid-cols-3 gap-3">
                    <label className="text-xs text-slate-300">
                      Effort (min)
                      <input
                        type="number"
                        min="0.25"
                        step="0.25"
                        value={pickerIntervalActiveMin}
                        onChange={(e) => setPickerIntervalActiveMin(e.target.value)}
                        className="mt-1 w-full rounded border border-[#0F4C5C]/55 bg-black px-2 py-2 text-sm text-white"
                      />
                    </label>
                    <label className="text-xs text-slate-300">
                      Récup / lent (min)
                      <input
                        type="number"
                        min="0"
                        step="0.25"
                        value={pickerIntervalRecoveryMin}
                        onChange={(e) => setPickerIntervalRecoveryMin(e.target.value)}
                        className="mt-1 w-full rounded border border-[#0F4C5C]/55 bg-black px-2 py-2 text-sm text-white"
                      />
                    </label>
                    <label className="text-xs text-slate-300">
                      Tours
                      <input
                        type="number"
                        min="1"
                        max="99"
                        value={pickerIntervalRounds}
                        onChange={(e) => setPickerIntervalRounds(e.target.value)}
                        className="mt-1 w-full rounded border border-[#0F4C5C]/55 bg-black px-2 py-2 text-sm text-white"
                      />
                    </label>
                  </div>
                  <p className="text-xs text-teal-200/90">Aperçu : {buildSeriesFromPicker()}</p>
                </div>
              ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <label className="text-xs text-slate-400">
                  Mode de volume
                  <select
                    value={pickerVolumeMode}
                    onChange={(e) => {
                      const mode = e.target.value;
                      setPickerVolumeMode(mode);
                      if (mode !== 'reps') {
                        setPickerRepsScope(REPS_SCOPES.TOTAL);
                      }
                      if (mode === 'minutes') {
                        setPickerMinutes((prev) => prev || '1');
                      } else if (mode === 'seconds') {
                        setPickerSeconds((prev) => prev || '30');
                      }
                    }}
                    className="mt-1 w-full rounded border border-[#0F4C5C]/55 bg-black px-2 py-2 text-sm text-white"
                  >
                    <option value="reps">Répétitions</option>
                    <option value="seconds">Secondes</option>
                    <option value="minutes">Minutes</option>
                  </select>
                </label>
                {pickerVolumeMode === 'reps' && (
                  <label className="text-xs text-slate-400">
                    Poids cible (kg, optionnel)
                    <input
                      type="number"
                      min="0"
                      value={pickerWeight}
                      onChange={(e) => setPickerWeight(e.target.value)}
                      className="mt-1 w-full rounded border border-[#0F4C5C]/55 bg-black px-2 py-2 text-sm text-white"
                    />
                  </label>
                )}
              </div>
              )}

              {!pickerIsFractionne && pickerVolumeMode === 'reps' && (
                <div className="space-y-3">
                  <label className="text-xs text-slate-400 block">
                    Type de répétitions
                    <select
                      value={pickerRepsScope}
                      onChange={(e) => setPickerRepsScope(e.target.value)}
                      className="mt-1 w-full rounded border border-[#0F4C5C]/55 bg-black px-2 py-2 text-sm text-white"
                    >
                      <option value={REPS_SCOPES.TOTAL}>Répétitions totales</option>
                      <option value={REPS_SCOPES.PER_HAND}>Répétitions par main</option>
                      <option value={REPS_SCOPES.PER_SIDE}>Répétitions par côté</option>
                    </select>
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                  <label className="text-xs text-slate-400">
                    Séries
                    <select
                      value={pickerSets}
                      onChange={(e) => setPickerSets(e.target.value)}
                      className="mt-1 w-full rounded border border-[#0F4C5C]/55 bg-black px-2 py-2 text-sm text-white"
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                        <option key={n} value={String(n)}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-xs text-slate-400">
                    {pickerRepsScope === REPS_SCOPES.PER_HAND
                      ? 'Reps par main'
                      : pickerRepsScope === REPS_SCOPES.PER_SIDE
                        ? 'Reps par côté'
                        : 'Reps'}
                    <select
                      value={
                        pickerRepsScope === REPS_SCOPES.PER_HAND
                          ? pickerRepsPerHand
                          : pickerRepsScope === REPS_SCOPES.PER_SIDE
                            ? pickerRepsPerSide
                            : pickerReps
                      }
                      onChange={(e) => {
                        const v = e.target.value;
                        if (pickerRepsScope === REPS_SCOPES.PER_HAND) setPickerRepsPerHand(v);
                        else if (pickerRepsScope === REPS_SCOPES.PER_SIDE) setPickerRepsPerSide(v);
                        else setPickerReps(v);
                      }}
                      className="mt-1 w-full rounded border border-[#0F4C5C]/55 bg-black px-2 py-2 text-sm text-white"
                    >
                      {Array.from({ length: 30 }, (_, i) => i + 1).map((n) => (
                        <option key={n} value={String(n)}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                </div>
              )}
              {!pickerIsFractionne && pickerVolumeMode === 'seconds' && (
                <div className="grid grid-cols-2 gap-3">
                  <label className="text-xs text-slate-400">
                    Séries
                    <select
                      value={pickerSets}
                      onChange={(e) => setPickerSets(e.target.value)}
                      className="mt-1 w-full rounded border border-[#0F4C5C]/55 bg-black px-2 py-2 text-sm text-white"
                    >
                      {PRESCRIPTION_SET_OPTIONS.map((n) => (
                        <option key={n} value={String(n)}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-xs text-slate-400">
                    Durée (secondes)
                    <select
                      value={pickerSeconds || '30'}
                      onChange={(e) => setPickerSeconds(e.target.value)}
                      className="mt-1 w-full rounded border border-[#0F4C5C]/55 bg-black px-2 py-2 text-sm text-white"
                    >
                      {PRESCRIPTION_TIME_OPTIONS.map((n) => (
                        <option key={n} value={String(n)}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </label>
                  <p className="col-span-2 text-xs text-teal-200/90">Aperçu : {buildSeriesFromPicker()}</p>
                </div>
              )}
              {!pickerIsFractionne && pickerVolumeMode === 'minutes' && (
                <div className="grid grid-cols-2 gap-3">
                  <label className="text-xs text-slate-400">
                    Séries
                    <select
                      value={pickerSets}
                      onChange={(e) => setPickerSets(e.target.value)}
                      className="mt-1 w-full rounded border border-[#0F4C5C]/55 bg-black px-2 py-2 text-sm text-white"
                    >
                      {PRESCRIPTION_SET_OPTIONS.map((n) => (
                        <option key={n} value={String(n)}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-xs text-slate-400">
                    Durée (minutes)
                    <select
                      value={pickerMinutes || '1'}
                      onChange={(e) => setPickerMinutes(e.target.value)}
                      className="mt-1 w-full rounded border border-[#0F4C5C]/55 bg-black px-2 py-2 text-sm text-white"
                    >
                      {PRESCRIPTION_MINUTE_OPTIONS.map((n) => (
                        <option key={n} value={String(n)}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </label>
                  <p className="col-span-2 text-xs text-teal-200/90">Aperçu : {buildSeriesFromPicker()}</p>
                </div>
              )}
            </div>
            <div className="border-t border-[#0F4C5C]/55 p-4 flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs text-slate-300 flex items-center gap-2">
                Position
                <select
                  value={pickerInsertAt}
                  onChange={(event) => setPickerInsertAt(event.target.value)}
                  className="rounded border border-[#0F4C5C]/55 bg-black px-2 py-2 text-sm text-white"
                >
                  <option value="end">À la fin</option>
                  {Array.from(
                    {
                      length:
                        pickerTargetVariant === PICKER_TARGET_VARIANTS.SALLE
                          ? program?.schedule?.[pickerContext.dayKey]?.salleVariants?.[
                              pickerTargetWeek === PICKER_TARGET_WEEKS.B ? 'semaineB' : 'semaineA'
                            ]?.exercises?.length || 0
                          : (program?.schedule?.[pickerContext.dayKey]?.exercises || []).filter(
                              isVisibleProgramExercise
                            ).length
                    },
                    (_, position) => (
                      <option key={position} value={String(position)}>
                        {position + 1}
                        {position === 1 ? ' — deuxième' : ''}
                      </option>
                    )
                  )}
                </select>
              </label>
              <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowExerciseBankPicker(false)}
                className="rounded border border-[#0F4C5C]/55 bg-black px-3 py-2 text-sm text-slate-300 hover:text-white"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleConfirmExerciseBankAdd}
                disabled={!pickerSelectedKey}
                className="rounded border border-[#0F5C45]/55 bg-[#0F5C45]/30 px-3 py-2 text-sm text-white disabled:opacity-50"
              >
                Ajouter au programme
              </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {circuitEditorState && (
        <CircuitEditor
          initialDefinition={circuitEditorState.definition}
          programs={program ? [program] : []}
          defaultAssignment={
            circuitEditorState.dayKey && program?.id
              ? { programId: program.id, dayNames: [circuitEditorState.dayKey] }
              : null
          }
          onSave={handleSaveCircuit}
          onCancel={closeCircuitEditor}
          onAssignToDay={handleAssignCircuit}
        />
      )}
    </div>
  );
};

export default ProgramDetailView;