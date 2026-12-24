/**
 * Inspecteurs Scene Studio par domaine — un système de config (patchProps), pas de duplication prefs.
 */
import React from 'react';
import { DATE_FONT_OPTIONS, DATE_FORMAT_OPTIONS } from '../../DateFace';

import { EDGE_PRESETS, EDGE_STYLE_META } from '../../edge/edgeStyles';
import { MATERIAL_PRESETS } from '../../materials/materialTokens';
import { PLAYER_RECOMMENDED_SIZE } from '../../player/playerComposition';
import { UNLOCK_MODELS } from '../../unlock/unlockModels';
import {
  ClockModelCatalog,
  EdgeStyleCatalog,
  MaterialCatalog,
  PlayerLayoutCatalog
} from '../StyleCatalog';
import { Field, SliderRow } from '../StudioFormControls';

export function ClockInspector({ item, patchProps }) {
  return (
    <>
      <details open className="atm-inspect-section">
        <summary>Styles</summary>
        <ClockModelCatalog
          value={item.props?.model || 'monumental'}
          onChange={(model) => patchProps({ model })}
        />
      </details>
      <details open className="atm-inspect-section">
        <summary>Typographie</summary>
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
        <Field label="Famille">
          <select
            className="atm-select"
            value={item.props?.fontFamily || DATE_FONT_OPTIONS[0].id}
            onChange={(e) => patchProps({ fontFamily: e.target.value })}
            data-testid="atm-clock-font"
          >
            {DATE_FONT_OPTIONS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
              </option>
            ))}
          </select>
        </Field>
        <SliderRow
          label="Graisse"
          value={item.props?.fontWeight ?? 500}
          min={300}
          max={800}
          step={100}
          onChange={(v) => patchProps({ fontWeight: v })}
        />
        <SliderRow
          label="Espacement"
          value={Math.round((item.props?.letterSpacing ?? 0) * 100)}
          min={-8}
          max={24}
          unit="%"
          onChange={(v) => patchProps({ letterSpacing: v / 100 })}
        />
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
      </details>
      <details className="atm-inspect-section">
        <summary>Couleur et opacité</summary>
        <Field label="Couleur">
          <input
            className="atm-select"
            type="color"
            value={item.props?.color || '#f4efe4'}
            onChange={(e) => patchProps({ color: e.target.value })}
          />
        </Field>
        <SliderRow
          label="Opacité"
          value={Math.round((item.props?.opacity ?? 1) * 100)}
          min={10}
          max={100}
          unit="%"
          onChange={(v) => patchProps({ opacity: v / 100 })}
          onReset={() => patchProps({ opacity: 1 })}
        />
        <div className="atm-chip-row">
          <button
            type="button"
            className="atm-chip"
            onClick={() =>
              patchProps({
                fontFamily: null,
                fontWeight: null,
                letterSpacing: null
              })
            }
          >
            Réinit. typographie
          </button>
          <button
            type="button"
            className="atm-chip"
            onClick={() => patchProps({ color: null, opacity: 1 })}
          >
            Réinit. couleur
          </button>
        </div>
      </details>
    </>
  );
}

export function DateInspector({ item, patchProps }) {
  const nowPreview = DATE_FORMAT_OPTIONS.find((f) => f.id === (item.props?.format || 'long'))?.label;
  const manual = (item.props?.typographyMode || 'auto') === 'manual';
  return (
    <>
      <details open className="atm-inspect-section">
        <summary>Apparence</summary>
        <Field label="Format de date">
          <select
            className="atm-select"
            value={item.props?.format || 'long'}
            onChange={(e) => patchProps({ format: e.target.value })}
            data-testid="atm-date-format"
          >
            {DATE_FORMAT_OPTIONS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
              </option>
            ))}
          </select>
          <p className="atm-field-hint">Aperçu type : {nowPreview}</p>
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
        <Field label="Casse">
          <button
            type="button"
            className="atm-chip"
            data-on={item.props?.uppercase !== false ? '1' : '0'}
            onClick={() => patchProps({ uppercase: item.props?.uppercase === false })}
          >
            Majuscules
          </button>
        </Field>
      </details>
      <details open className="atm-inspect-section">
        <summary>Typographie</summary>
        <Field label="Mode">
          <select
            className="atm-select"
            value={item.props?.typographyMode || 'auto'}
            onChange={(e) => patchProps({ typographyMode: e.target.value })}
            data-testid="atm-date-typo-mode"
          >
            <option value="auto">Automatique (suit le module)</option>
            <option value="manual">Manuel (taille indépendante)</option>
          </select>
        </Field>
        {manual ? (
          <SliderRow
            label="Taille de police"
            value={item.props?.fontPx || 22}
            min={10}
            max={72}
            unit="px"
            onChange={(v) => patchProps({ fontPx: v, typographyMode: 'manual' })}
          />
        ) : null}
        <Field label="Famille">
          <select
            className="atm-select"
            value={item.props?.fontFamily || DATE_FONT_OPTIONS[0].id}
            onChange={(e) => patchProps({ fontFamily: e.target.value })}
          >
            {DATE_FONT_OPTIONS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
              </option>
            ))}
          </select>
        </Field>
        <SliderRow
          label="Graisse"
          value={Number(item.props?.fontWeight) || 500}
          min={300}
          max={800}
          step={100}
          onChange={(v) => patchProps({ fontWeight: v })}
        />
        <SliderRow
          label="Espacement des lettres"
          value={Math.round((item.props?.letterSpacing ?? 0.04) * 100)}
          min={-5}
          max={30}
          unit="%"
          onChange={(v) => patchProps({ letterSpacing: v / 100 })}
        />
        <Field label="Comportement du texte">
          <select
            className="atm-select"
            value={item.props?.wrapMode || 'wrap'}
            onChange={(e) => {
              const wrapMode = e.target.value;
              if (wrapMode === 'fixed') {
                patchProps({ wrapMode, typographyMode: 'manual', fontPx: item.props?.fontPx || 22 });
              } else {
                patchProps({ wrapMode });
              }
            }}
          >
            <option value="single">Une ligne</option>
            <option value="wrap">Retour naturel</option>
            <option value="fixed">Taille fixe</option>
          </select>
        </Field>
      </details>
      <details className="atm-inspect-section">
        <summary>Couleur et opacité</summary>
        <Field label="Couleur">
          <input
            className="atm-select"
            type="color"
            value={item.props?.color || '#f4efe4'}
            onChange={(e) => patchProps({ color: e.target.value })}
          />
        </Field>
        <SliderRow
          label="Opacité"
          value={Math.round((item.props?.opacity ?? 1) * 100)}
          min={10}
          max={100}
          unit="%"
          onChange={(v) => patchProps({ opacity: v / 100 })}
          onReset={() => patchProps({ opacity: 1 })}
        />
        <button
          type="button"
          className="atm-chip"
          onClick={() => patchProps({ color: null, opacity: 1 })}
        >
          Réinit. couleur
        </button>
      </details>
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

export function PlayerInspector({ item, patchProps, patchItem }) {
  return (
    <>
      <details open className="atm-inspect-section">
        <summary>Styles</summary>
        <PlayerLayoutCatalog
          value={item.props?.layout || 'floating'}
          onChange={(layout) => patchProps({ layout })}
        />
        <p className="atm-field-hint">Chaque format change la construction graphique, pas seulement les proportions.</p>
      </details>
      <details className="atm-inspect-section">
        <summary>Matériau</summary>
        <MaterialCatalog
          value={item.props?.material || ''}
          onChange={(material) => patchProps({ material })}
        />
        {!item.props?.material ? (
          <p className="atm-field-hint">Par défaut : matériau lié au format ({Object.keys(MATERIAL_PRESETS).length} disponibles).</p>
        ) : null}
      </details>
      <details className="atm-inspect-section">
        <summary>Composition</summary>
        <button
          type="button"
          className="atm-chip"
          onClick={() => {
            const rec = PLAYER_RECOMMENDED_SIZE[item.props?.layout || 'floating'];
            if (!rec || !patchItem) return;
            patchItem({ w: rec.w, h: rec.h });
          }}
        >
          Appliquer dimensions recommandées
        </button>
        <p className="atm-field-hint">Conserve votre contrôle : ne s’applique que sur demande.</p>
      </details>
      <details className="atm-inspect-section">
        <summary>Source musicale</summary>
        <span className="atm-field-hint">
          Utiliser « Connexion musicale » dans la barre — indépendant de la scène. Commandes et timer
          restent canoniques (Playback Clock).
        </span>
      </details>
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
  const style = item.props?.style || 'ambient';
  const meta = EDGE_STYLE_META[style] || EDGE_STYLE_META.ambient;
  return (
    <>
      <details open className="atm-inspect-section">
        <summary>Styles</summary>
        <EdgeStyleCatalog value={style} onChange={(s) => patchProps({ style: s })} />
        <p className="atm-field-hint" data-testid="atm-edge-style">
          Actif : <strong>{meta.label}</strong> — {meta.blurb}
        </p>
        <Field label="Géométrie" hint="Contour de scène = périmètre réel ; Cadre local = X/Y/L/H du calque">
          <select
            className="atm-select"
            value={item.props?.geometryMode === 'local-frame' ? 'local-frame' : 'scene-perimeter'}
            onChange={(e) => patchProps({ geometryMode: e.target.value })}
            data-testid="atm-edge-geometry"
          >
            <option value="scene-perimeter">Contour de scène</option>
            <option value="local-frame">Cadre local</option>
          </select>
        </Field>
        <Field label="Plan d’ambiance" hint="Derrière = sous les modules ; Premier plan = volontaire">
          <select
            className="atm-select"
            value={item.props?.layerPlacement === 'front' ? 'front' : 'behind'}
            onChange={(e) => patchProps({ layerPlacement: e.target.value })}
          >
            <option value="behind">Ambiance (derrière)</option>
            <option value="front">Premier plan</option>
          </select>
        </Field>
        <Field label="Zones de l’écran">
          <select
            className="atm-select"
            value={item.props?.zoneMask || 'full'}
            onChange={(e) => patchProps({ zoneMask: e.target.value })}
          >
            <option value="full">Contour complet</option>
            <option value="top-bottom">Haut et bas</option>
            <option value="sides">Côtés</option>
            <option value="corners">Angles</option>
            <option value="custom">Asymétrique (poids)</option>
          </select>
        </Field>
        {(item.props?.zoneMask || 'full') === 'custom' ? (
          <>
            <SliderRow
              label="Haut"
              value={Math.round(((item.props?.zoneWeights || [1, 1, 1, 1])[0] ?? 1) * 100)}
              min={0}
              max={100}
              unit="%"
              onChange={(v) => {
                const z = [...(item.props?.zoneWeights || [1, 1, 1, 1])];
                z[0] = v / 100;
                patchProps({ zoneWeights: z, zoneMask: 'custom' });
              }}
            />
            <SliderRow
              label="Droite"
              value={Math.round(((item.props?.zoneWeights || [1, 1, 1, 1])[1] ?? 1) * 100)}
              min={0}
              max={100}
              unit="%"
              onChange={(v) => {
                const z = [...(item.props?.zoneWeights || [1, 1, 1, 1])];
                z[1] = v / 100;
                patchProps({ zoneWeights: z, zoneMask: 'custom' });
              }}
            />
            <SliderRow
              label="Bas"
              value={Math.round(((item.props?.zoneWeights || [1, 1, 1, 1])[2] ?? 1) * 100)}
              min={0}
              max={100}
              unit="%"
              onChange={(v) => {
                const z = [...(item.props?.zoneWeights || [1, 1, 1, 1])];
                z[2] = v / 100;
                patchProps({ zoneWeights: z, zoneMask: 'custom' });
              }}
            />
            <SliderRow
              label="Gauche"
              value={Math.round(((item.props?.zoneWeights || [1, 1, 1, 1])[3] ?? 1) * 100)}
              min={0}
              max={100}
              unit="%"
              onChange={(v) => {
                const z = [...(item.props?.zoneWeights || [1, 1, 1, 1])];
                z[3] = v / 100;
                patchProps({ zoneWeights: z, zoneMask: 'custom' });
              }}
            />
          </>
        ) : null}
        <Field label="Comportement">
          <div className="atm-chip-row">
            {Object.entries(EDGE_PRESETS).map(([id, preset]) => (
              <button
                key={id}
                type="button"
                className="atm-chip"
                onClick={() =>
                  patchProps({
                    intensity: preset.intensity,
                    depth: preset.depth,
                    diffusion: preset.diffusion,
                    musicalSensitivity: preset.musicalSensitivity,
                    speed: (item.props?.speed || 1) * (preset.speedFactor / (item.props?._lastPresetFactor || 1)),
                    _lastPresetFactor: preset.speedFactor
                  })
                }
              >
                {id === 'doux' ? 'Doux' : id === 'naturel' ? 'Naturel' : id === 'dynamique' ? 'Dynamique' : 'Intense'}
              </button>
            ))}
          </div>
        </Field>
      </details>
      <details open className="atm-inspect-section">
        <summary>Réglages principaux</summary>
        <SliderRow
          label="Intensité"
          value={Math.round((item.props?.intensity ?? 0.62) * 100)}
          min={0}
          max={100}
          unit="%"
          hint="Émission lumineuse (0 = transparent)"
          onChange={(v) => patchProps({ intensity: v / 100 })}
        />
        <SliderRow
          label="Profondeur"
          value={Math.round((item.props?.depth ?? 0.55) * 100)}
          min={0}
          max={100}
          unit="%"
          hint="Pénétration vers l’intérieur"
          onChange={(v) => patchProps({ depth: v / 100 })}
        />
        <SliderRow
          label="Épaisseur"
          value={Math.round(item.props?.width ?? 48)}
          min={12}
          max={120}
          unit="px"
          hint="Noyau du trait lumineux"
          onChange={(v) => patchProps({ width: v })}
        />
        <SliderRow
          label="Sensibilité musicale"
          value={Math.round((item.props?.musicalSensitivity ?? 0.75) * 100)}
          min={0}
          max={100}
          unit="%"
          hint="Réaction au signal WASAPI réel"
          onChange={(v) => patchProps({ musicalSensitivity: v / 100 })}
        />
        <SliderRow
          label="Vitesse"
          value={Math.round((item.props?.speed ?? 1) * 100)}
          min={20}
          max={200}
          unit="%"
          onChange={(v) => patchProps({ speed: v / 100 })}
        />
        <SliderRow
          label="Diffusion"
          value={Math.round((item.props?.diffusion ?? 0.55) * 100)}
          min={0}
          max={100}
          unit="%"
          hint="Étendue du halo (indépendant de l’intensité)"
          onChange={(v) => patchProps({ diffusion: v / 100 })}
        />
      </details>
      <details className="atm-inspect-section">
        <summary>Avancé — enveloppes</summary>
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
          label="Spatial"
          value={Math.round((item.props?.spatial ?? 0.45) * 100)}
          min={0}
          max={100}
          unit="%"
          onChange={(v) => patchProps({ spatial: v / 100 })}
        />
      </details>
    </>
  );
}

export function CoverFlowInspector({ item, patchProps }) {
  return (
    <>
      <details open className="atm-inspect-section">
        <summary>Présentation</summary>
        <Field label="Mode">
          <select
            className="atm-select"
            value={item.props?.mode || 'flow'}
            onChange={(e) => patchProps({ mode: e.target.value })}
          >
            <option value="flow">Cover Flow classique</option>
            <option value="gallery">Galerie horizontale</option>
            <option value="stack">Pochettes empilées</option>
            <option value="floating">Galerie flottante</option>
            <option value="editorial">Présentation éditoriale</option>
            <option value="solo">Pochette unique</option>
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
        <p className="atm-field-hint">Historique local observé — ce n’est pas la file d’attente Spotify.</p>
      </details>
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
      return <PlayerInspector item={item} patchProps={patchProps} patchItem={patchItem} />;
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
