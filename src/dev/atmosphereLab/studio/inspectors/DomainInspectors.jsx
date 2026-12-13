/**
 * Inspecteurs Scene Studio par domaine — un système de config (patchProps), pas de duplication prefs.
 */
import React from 'react';
import { DATE_FORMAT_OPTIONS } from '../../DateFace';
import { UNLOCK_MODELS } from '../../unlock/unlockModels';
import { Field, SliderRow } from '../StudioFormControls';

export function ClockInspector({ item, patchProps }) {
  return (
    <>
      <Field label="Modèle">
        <select
          className="atm-select"
          value={item.props?.model || 'monumental'}
          onChange={(e) => patchProps({ model: e.target.value })}
        >
          <option value="monumental">Monumentale</option>
          <option value="apple">Minimaliste</option>
          <option value="editorial">Éditoriale</option>
          <option value="vertical">Verticale</option>
          <option value="vertical-rotated">Verticale tournée</option>
          <option value="momentum">Momentum</option>
        </select>
      </Field>
      <Field label="Adaptation">
        <select
          className="atm-select"
          value={item.props?.sizingMode || 'auto'}
          onChange={(e) => patchProps({ sizingMode: e.target.value })}
        >
          <option value="auto">Ajustement automatique</option>
          <option value="free">Libre (largeur/hauteur)</option>
          <option value="preserve">Proportions conservées</option>
          <option value="manual">Taille typo manuelle</option>
        </select>
      </Field>
      {(item.props?.sizingMode || 'auto') === 'manual' ? (
        <SliderRow
          label="Taille"
          value={item.props?.fontPx || 140}
          min={48}
          max={220}
          unit="px"
          onChange={(v) => patchProps({ fontPx: v })}
        />
      ) : null}
      <Field label="Secondes">
        <button
          type="button"
          className="atm-chip"
          data-on={item.props?.showSeconds ? '1' : '0'}
          onClick={() => patchProps({ showSeconds: !item.props?.showSeconds })}
        >
          Afficher
        </button>
      </Field>
    </>
  );
}

export function DateInspector({ item, patchProps }) {
  return (
    <>
      <Field label="Format">
        <select
          className="atm-select"
          value={item.props?.format || 'long'}
          onChange={(e) => patchProps({ format: e.target.value })}
        >
          {DATE_FORMAT_OPTIONS.map((f) => (
            <option key={f.id} value={f.id}>
              {f.label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Alignement">
        <select
          className="atm-select"
          value={item.props?.align || 'center'}
          onChange={(e) => patchProps({ align: e.target.value })}
        >
          <option value="left">Gauche</option>
          <option value="center">Centre</option>
          <option value="right">Droite</option>
        </select>
      </Field>
    </>
  );
}

export function CalendarInspector({ item, patchProps }) {
  return (
    <>
      <details open className="atm-inspect-section">
        <summary>Apparence & densité</summary>
        <Field label="Densité en-tête">
          <select
            className="atm-select"
            value={item.props?.headerMode || 'standard'}
            onChange={(e) => patchProps({ headerMode: e.target.value })}
            data-testid="atm-cal-header-mode"
          >
            <option value="compact">Compact</option>
            <option value="standard">Standard</option>
            <option value="detailed">Détaillé</option>
          </select>
        </Field>
        <Field label="Richesse des marqueurs (CAL-33)">
          <select
            className="atm-select"
            value={item.props?.markersMode || 'standard'}
            onChange={(e) => patchProps({ markersMode: e.target.value })}
            data-testid="atm-cal-markers-mode-inspect"
          >
            <option value="compact">Compact — condensés</option>
            <option value="standard">Standard — barres activités</option>
            <option value="detailed">Détaillé — catégories Sport</option>
          </select>
        </Field>
        <Field label="Surface">
          <select
            className="atm-select"
            value={item.props?.surface || 'glass'}
            onChange={(e) => patchProps({ surface: e.target.value })}
          >
            <option value="glass">Verre</option>
            <option value="none">Sans surface</option>
            <option value="solid">Unie</option>
          </select>
        </Field>
      </details>
      <details open className="atm-inspect-section">
        <summary>Composition</summary>
        <Field label="Mois civils">
          <select
            className="atm-select"
            value={item.props?.monthCount || 1}
            onChange={(e) => patchProps({ monthCount: Number(e.target.value) })}
          >
            <option value={1}>1 mois</option>
            <option value={2}>2 mois</option>
            <option value={3}>3 mois</option>
            <option value={4}>4 mois</option>
            <option value={6}>6 mois</option>
            <option value={8}>8 mois</option>
          </select>
        </Field>
        <Field label="Présentation">
          <select
            className="atm-select"
            value={item.props?.view || 'sport'}
            onChange={(e) => patchProps({ view: e.target.value })}
          >
            <option value="sport">Calendrier Sport</option>
            <option value="heatmap">Heatmap</option>
            <option value="stats">Récapitulatif</option>
          </select>
        </Field>
      </details>
      <details className="atm-inspect-section">
        <summary>Contenu & source</summary>
        <Field label="Statistiques">
          <select
            className="atm-select"
            value={item.props?.statsMode || 'sessions'}
            onChange={(e) => patchProps({ statsMode: e.target.value })}
          >
            <option value="none">Masquées</option>
            <option value="sessions">Séances</option>
            <option value="sessions-reps">Séances + reps</option>
            <option value="all">Toutes</option>
          </select>
        </Field>
        <p className="atm-field-hint">
          Source Sport : identité Auth Momentum. Densité Compact/Standard/Détaillé toujours
          modifiable ici (CAL-32 / UX-REV-01).
        </p>
      </details>
    </>
  );
}

export function PlayerInspector({ item, patchProps }) {
  return (
    <>
      <Field label="Format">
        <select
          className="atm-select"
          value={item.props?.layout || 'floating'}
          onChange={(e) => patchProps({ layout: e.target.value })}
        >
          <option value="floating">Flottant</option>
          <option value="cover">Pochette dominante</option>
          <option value="minimal">Minimal</option>
          <option value="compact">Compact</option>
          <option value="editorial">Éditorial</option>
          <option value="vertical">Vertical</option>
        </select>
      </Field>
      <Field label="Source musicale">
        <span className="atm-field-hint">
          Utiliser « Connexion musicale » dans la barre d&apos;interface — indépendant de la scène.
        </span>
      </Field>
    </>
  );
}

export function SessionTodayInspector({ item, patchProps }) {
  return (
    <>
      <Field label="Détail">
        <select
          className="atm-select"
          value={item.props?.detail || 'auto'}
          onChange={(e) => patchProps({ detail: e.target.value })}
        >
          <option value="auto">Auto (selon taille)</option>
          <option value="compact">Compact</option>
          <option value="standard">Standard</option>
          <option value="extended">Étendu (séries)</option>
        </select>
      </Field>
      <Field label="Surface">
        <select
          className="atm-select"
          value={item.props?.surface || 'glass'}
          onChange={(e) => patchProps({ surface: e.target.value })}
        >
          <option value="glass">Verre</option>
          <option value="none">Sans surface</option>
          <option value="solid">Unie</option>
        </select>
      </Field>
    </>
  );
}

export function ChallengesInspector({ item, patchProps }) {
  return (
    <>
      <Field label="Terminés">
        <label className="atm-check">
          <input
            type="checkbox"
            checked={Boolean(item.props?.showCompleted)}
            onChange={(e) => patchProps({ showCompleted: e.target.checked })}
          />
          Afficher les défis terminés
        </label>
      </Field>
      <Field label="Surface">
        <select
          className="atm-select"
          value={item.props?.surface || 'glass'}
          onChange={(e) => patchProps({ surface: e.target.value })}
        >
          <option value="glass">Verre</option>
          <option value="none">Sans surface</option>
          <option value="solid">Unie</option>
        </select>
      </Field>
    </>
  );
}

export function GtgInspector({ item, patchProps }) {
  return (
    <Field label="Surface">
      <select
        className="atm-select"
        value={item.props?.surface || 'glass'}
        onChange={(e) => patchProps({ surface: e.target.value })}
      >
        <option value="glass">Verre</option>
        <option value="none">Sans surface</option>
        <option value="solid">Unie</option>
      </select>
    </Field>
  );
}

export function UnlockButtonInspector({
  item,
  patchItem,
  patchProps,
  unlockAppearance,
  onUnlockAppearanceChange
}) {
  return (
    <>
      <Field label="Modèle">
        <select
          className="atm-select"
          value={item.props?.modelId || item.variant || 'U02'}
          onChange={(e) => {
            const modelId = e.target.value;
            const defaults = UNLOCK_MODELS[modelId]?.defaults || {};
            patchItem({
              variant: modelId,
              props: { ...item.props, modelId, appearance: { ...defaults, modelId } }
            });
            onUnlockAppearanceChange?.({ ...unlockAppearance, modelId, ...defaults });
          }}
        >
          {Object.values(UNLOCK_MODELS).map((m) => (
            <option key={m.id} value={m.id}>
              {m.id} · {m.label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Aperçu seul (ne navigue pas)">
        <input
          type="checkbox"
          checked={Boolean(item.props?.previewOnly)}
          onChange={(e) => patchProps({ previewOnly: e.target.checked })}
        />
      </Field>
      <p className="atm-field-hint">
        Personnalisation complète dans l’onglet Déverrouillage. Sécurité = App Lock.
      </p>
    </>
  );
}

export function EdgeInspector({ item, patchProps }) {
  return (
    <>
      <Field label="Style lumière">
        <select
          className="atm-select"
          value={item.props?.style || 'ambient'}
          onChange={(e) => patchProps({ style: e.target.value })}
        >
          <option value="ambient">Ambient</option>
          <option value="pulse">Pulse</option>
          <option value="liquid">Liquid</option>
          <option value="liquid-wave">Liquid-Wave</option>
          <option value="aurora">Aurora</option>
          <option value="spectrum">Spectrum</option>
          <option value="minimal">Minimal</option>
        </select>
      </Field>
      <SliderRow
        label="Intensité"
        value={Math.round((item.props?.intensity ?? 0.8) * 100)}
        min={0}
        max={100}
        unit="%"
        onChange={(v) => patchProps({ intensity: v / 100 })}
      />
      <SliderRow
        label="Attaque"
        value={Math.round(item.props?.attackMs ?? 90)}
        min={20}
        max={400}
        unit="ms"
        onChange={(v) => patchProps({ attackMs: v })}
      />
      <SliderRow
        label="Relâche"
        value={Math.round(item.props?.releaseMs ?? 420)}
        min={80}
        max={1200}
        unit="ms"
        onChange={(v) => patchProps({ releaseMs: v })}
      />
      <SliderRow
        label="Diffusion"
        value={Math.round((item.props?.diffusion ?? 0.55) * 100)}
        min={0}
        max={100}
        unit="%"
        onChange={(v) => patchProps({ diffusion: v / 100 })}
      />
      <SliderRow
        label="Spatial"
        value={Math.round((item.props?.spatial ?? 0.45) * 100)}
        min={0}
        max={100}
        unit="%"
        onChange={(v) => patchProps({ spatial: v / 100 })}
      />
    </>
  );
}

export function CoverFlowInspector({ item, patchProps }) {
  return (
    <>
      <Field label="Mode">
        <select
          className="atm-select"
          value={item.props?.mode || 'flow'}
          onChange={(e) => patchProps({ mode: e.target.value })}
        >
          <option value="solo">Pochette unique</option>
          <option value="flow">Cover Flow</option>
          <option value="history">Historique</option>
        </select>
      </Field>
      <Field label="Pochette">
        <select
          className="atm-select"
          value={item.props?.fitMode || 'cover'}
          onChange={(e) => patchProps({ fitMode: e.target.value })}
        >
          <option value="cover">Crop volontaire</option>
          <option value="contain">Pochette entière</option>
        </select>
      </Field>
    </>
  );
}

/** Routeur domaine — conserve un seul pipeline patchProps. */
export function DomainTypeInspector({
  item,
  patchItem,
  patchProps,
  unlockAppearance,
  onUnlockAppearanceChange
}) {
  if (!item) return null;
  switch (item.type) {
    case 'clock':
      return <ClockInspector item={item} patchProps={patchProps} />;
    case 'date':
      return <DateInspector item={item} patchProps={patchProps} />;
    case 'calendar':
      return <CalendarInspector item={item} patchProps={patchProps} />;
    case 'player':
      return <PlayerInspector item={item} patchProps={patchProps} />;
    case 'sessionToday':
      return <SessionTodayInspector item={item} patchProps={patchProps} />;
    case 'challenges':
      return <ChallengesInspector item={item} patchProps={patchProps} />;
    case 'gtg':
      return <GtgInspector item={item} patchProps={patchProps} />;
    case 'unlockButton':
      return (
        <UnlockButtonInspector
          item={item}
          patchItem={patchItem}
          patchProps={patchProps}
          unlockAppearance={unlockAppearance}
          onUnlockAppearanceChange={onUnlockAppearanceChange}
        />
      );
    case 'edge':
      return <EdgeInspector item={item} patchProps={patchProps} />;
    case 'coverFlow':
      return <CoverFlowInspector item={item} patchProps={patchProps} />;
    default:
      return null;
  }
}
