/**
 * Lyrics Studio — sync, offset, styles, surface, diag.
 * Préférences via lyricsStylePrefs (setStylePrefs) — pas de duplication.
 */
import React, { useState } from 'react';
import {
  LYRIC_FONT_OPTIONS,
  LYRIC_STYLE_META,
  getStylePrefs,
  lyricsStatusLabel,
  setStylePrefs
} from '../../lyricsStylePrefs';
import { Field, SliderRow, fmtMs } from '../StudioFormControls';

const OFFSET_CHIPS = [-250, -100, -50, 50, 100, 250];

export default function LyricsInspector({
  item,
  patchItem,
  patchProps,
  lyricsDiag,
  clockSnap
}) {
  const [devDiag, setDevDiag] = useState(false);

  return (
    <section className="atm-studio-section">
      <h3>Lyrics Studio</h3>
      {item?.type === 'lyrics' ? (
        <>
          <div className="atm-lyrics-primary-actions">
            <button
              type="button"
              className="atm-btn atm-btn-primary"
              data-testid="lyrics-search-sync"
              onClick={() => {
                let allow = Boolean(item.props?.allowLrclib);
                if (!allow) {
                  const ok = window.confirm(
                    'Autoriser LRCLIB ? Titre et artiste seront envoyés à lrclib.net (opt-in explicite).'
                  );
                  if (!ok) return;
                  allow = true;
                }
                patchProps({
                  allowLrclib: allow,
                  autoSync: true,
                  searchNonce: Date.now()
                });
              }}
            >
              Rechercher et synchroniser
            </button>
            <p className="atm-lyrics-status-line" data-testid="lyrics-status-label">
              {lyricsStatusLabel({
                status: lyricsDiag?.status,
                kind: lyricsDiag?.kind,
                hasMedia: lyricsDiag?.hasMedia !== false,
                candidateCount: lyricsDiag?.candidates?.length || 0
              })}
            </p>
          </div>

          <div className="atm-chip-row">
            <button
              type="button"
              className="atm-chip"
              data-on={item.props?.allowLrclib ? '1' : '0'}
              onClick={() => {
                if (!item.props?.allowLrclib) {
                  const ok = window.confirm(
                    'Autoriser LRCLIB ? Titre et artiste seront envoyés à lrclib.net (opt-in explicite).'
                  );
                  if (!ok) return;
                }
                patchProps({ allowLrclib: !item.props?.allowLrclib });
              }}
            >
              Source LRCLIB
            </button>
            <button
              type="button"
              className="atm-chip"
              data-on={item.props?.autoSync !== false ? '1' : '0'}
              onClick={() => patchProps({ autoSync: item.props?.autoSync === false })}
            >
              Auto au changement
            </button>
          </div>

          <Field label="Fichier LRC local">
            <input
              type="file"
              accept=".lrc,text/plain"
              className="atm-file"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                patchProps({ localLrcText: await f.text() });
              }}
            />
          </Field>

          <p className="atm-field-hint" data-testid="lyrics-offset-sign">
            Offset manuel : négatif = paroles plus tôt ; positif = plus tard. Distinct du clock, du
            offset fichier LRC et du délai d’animation. Mémorisé par morceau si une piste est active.
          </p>
          <div className="atm-chip-row">
            {OFFSET_CHIPS.map((ms) => (
              <button
                key={ms}
                type="button"
                className="atm-chip"
                onClick={() =>
                  patchProps({ userOffsetMs: (item.props?.userOffsetMs || 0) + ms })
                }
              >
                {ms > 0 ? `+${ms}` : ms} ms
              </button>
            ))}
            <button type="button" className="atm-chip" onClick={() => patchProps({ userOffsetMs: 0 })}>
              Reset scène
            </button>
          </div>
          <SliderRow
            label="Offset scène (négatif = plus tôt)"
            value={item.props?.userOffsetMs || 0}
            min={-2000}
            max={2000}
            step={10}
            unit="ms"
            onChange={(v) => patchProps({ userOffsetMs: v })}
            onReset={() => patchProps({ userOffsetMs: 0 })}
          />
          <div className="atm-chip-row">
            <button
              type="button"
              className="atm-chip"
              data-testid="lyrics-offset-remember-track"
              onClick={() => {
                const key = lyricsDiag?.trackKey;
                if (!key) return;
                import('../../lyricsOffsetStore.js').then((m) => {
                  m.saveTrackLyricsOffsetMs(key, item.props?.userOffsetMs || 0, {
                    title: lyricsDiag?.candidates?.[0]?.title,
                    artist: lyricsDiag?.candidates?.[0]?.artist,
                    lyricsSource: lyricsDiag?.source
                  });
                });
              }}
            >
              Mémoriser pour ce morceau
            </button>
            <button
              type="button"
              className="atm-chip"
              data-testid="lyrics-offset-clear-track"
              onClick={() => {
                const key = lyricsDiag?.trackKey;
                if (!key) return;
                import('../../lyricsOffsetStore.js').then((m) => m.clearTrackLyricsOffsetMs(key));
              }}
            >
              Oublier offset piste
            </button>
          </div>

          {lyricsDiag?.candidates?.length ? (
            <div className="atm-cand-list">
              <h4>Versions disponibles</h4>
              {lyricsDiag.candidates.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className="atm-cand"
                  data-on={String(item.props?.preferredCandidateId) === String(c.id) ? '1' : '0'}
                  onClick={() => patchProps({ preferredCandidateId: c.id })}
                >
                  <strong>
                    {c.title} · {c.artist}
                  </strong>
                  <small>
                    {c.synced ? 'sync' : 'statique'} · score {c.score}
                    {c.album ? ` · ${c.album}` : ''}
                  </small>
                </button>
              ))}
            </div>
          ) : null}

          <div className="atm-style-grid">
            {LYRIC_STYLE_META.map((s) => (
              <button
                key={s.id}
                type="button"
                className="atm-style-tile"
                data-on={(item.props?.model || 'flow') === s.id ? '1' : '0'}
                onClick={() => {
                  const next = setStylePrefs(item.props || {}, s.id, {});
                  patchItem({ props: { ...next, model: s.id } });
                }}
              >
                <span className="atm-style-sample" style={{ fontFamily: s.font }}>
                  {s.sample}
                </span>
                <strong>{s.label}</strong>
                <small>{s.blurb}</small>
              </button>
            ))}
          </div>

          <Field label="Police de ce style">
            <select
              className="atm-select"
              value={getStylePrefs(item.props, item.props?.model || 'flow').fontFamily}
              onChange={(e) =>
                patchItem({
                  props: setStylePrefs(item.props || {}, item.props?.model || 'flow', {
                    fontFamily: e.target.value
                  })
                })
              }
            >
              {LYRIC_FONT_OPTIONS.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Contraste">
            <select
              className="atm-select"
              value={item.props?.contrastMode || 'adaptive'}
              onChange={(e) => patchProps({ contrastMode: e.target.value })}
            >
              <option value="adaptive">Automatique</option>
              <option value="palette">Palette musicale</option>
              <option value="bw">Blanc / noir</option>
              <option value="manual">Manuel</option>
              <option value="veil">Voile</option>
              <option value="shadow">Ombre</option>
              <option value="outline">Contour</option>
              <option value="none">Aucun</option>
            </select>
          </Field>

          <Field label="Couleur phrase active">
            <input
              type="color"
              className="atm-color"
              value={
                /^#[0-9a-fA-F]{6}$/.test(item.props?.colorActive || '')
                  ? item.props.colorActive
                  : '#f5f0e8'
              }
              onChange={(e) =>
                patchProps({ colorActive: e.target.value, contrastMode: 'manual' })
              }
            />
          </Field>
          <Field label="Couleur phrases secondaires">
            <input
              type="color"
              className="atm-color"
              value={
                /^#[0-9a-fA-F]{6}$/.test(item.props?.colorSecondary || '')
                  ? item.props.colorSecondary
                  : '#c8c2b8'
              }
              onChange={(e) => patchProps({ colorSecondary: e.target.value })}
            />
          </Field>

          <SliderRow
            label="Opacité active"
            value={Math.round((item.props?.opacityActive ?? 1) * 100)}
            min={20}
            max={100}
            unit="%"
            onChange={(v) => patchProps({ opacityActive: v / 100 })}
            onReset={() => patchProps({ opacityActive: 1 })}
          />
          <SliderRow
            label="Opacité secondaires"
            value={Math.round((item.props?.opacitySecondary ?? 0.55) * 100)}
            min={0}
            max={100}
            unit="%"
            onChange={(v) => patchProps({ opacitySecondary: v / 100 })}
            onReset={() => patchProps({ opacitySecondary: 0.55 })}
          />
          <SliderRow
            label="Flou secondaires"
            value={Number(item.props?.blurSecondary ?? 0.4)}
            min={0}
            max={8}
            step={0.1}
            unit="px"
            onChange={(v) => patchProps({ blurSecondary: v })}
            onReset={() => patchProps({ blurSecondary: 0.4 })}
          />
          <SliderRow
            label="Taille relatives (sec.)"
            value={Math.round((item.props?.secondaryScale ?? 0.82) * 100)}
            min={50}
            max={100}
            unit="%"
            onChange={(v) => patchProps({ secondaryScale: v / 100 })}
          />
          <SliderRow
            label="Opacité précédentes"
            value={Math.round((item.props?.prevOpacity ?? item.props?.opacitySecondary ?? 0.55) * 100)}
            min={0}
            max={100}
            unit="%"
            onChange={(v) => patchProps({ prevOpacity: v / 100 })}
          />
          <SliderRow
            label="Opacité suivantes"
            value={Math.round((item.props?.nextOpacity ?? item.props?.opacitySecondary ?? 0.55) * 100)}
            min={0}
            max={100}
            unit="%"
            onChange={(v) => patchProps({ nextOpacity: v / 100 })}
          />

          <h4 className="atm-subhead">Surface (indépendante du texte)</h4>
          <SliderRow
            label="Opacité surface"
            value={Math.round((item.props?.surfaceOpacity ?? 0.42) * 100)}
            min={0}
            max={100}
            unit="%"
            onChange={(v) => patchProps({ surfaceOpacity: v / 100 })}
            onReset={() => patchProps({ surfaceOpacity: 0 })}
          />
          <SliderRow
            label="Flou surface"
            value={Number(item.props?.surfaceBlur ?? 14)}
            min={0}
            max={40}
            unit="px"
            onChange={(v) => patchProps({ surfaceBlur: v })}
            onReset={() => patchProps({ surfaceBlur: 14 })}
          />
          <SliderRow
            label="Rayon surface"
            value={Number(item.props?.surfaceRadius ?? 18)}
            min={0}
            max={48}
            unit="px"
            onChange={(v) => patchProps({ surfaceRadius: v })}
          />
          <Field label="Couleur surface">
            <input
              type="color"
              className="atm-color"
              value={
                /^#[0-9a-fA-F]{6}$/.test(item.props?.surfaceColor || '')
                  ? item.props.surfaceColor
                  : '#1a1410'
              }
              onChange={(e) => patchProps({ surfaceColor: e.target.value })}
            />
          </Field>
        </>
      ) : (
        <p className="atm-muted">Sélectionnez le calque Paroles pour régler le style.</p>
      )}

      <div className="atm-user-diag">
        <h4>État des paroles</h4>
        <dl className="atm-diag-dl">
          <div>
            <dt>Résumé</dt>
            <dd>
              {lyricsStatusLabel({
                status: lyricsDiag?.status,
                kind: lyricsDiag?.kind,
                hasMedia: lyricsDiag?.hasMedia !== false,
                candidateCount: lyricsDiag?.candidates?.length || 0
              })}
            </dd>
          </div>
          <div>
            <dt>Source</dt>
            <dd>{lyricsDiag?.source || '—'}</dd>
          </div>
          <div>
            <dt>État</dt>
            <dd>{lyricsDiag?.status || '—'}</dd>
          </div>
          <div>
            <dt>Correspondance</dt>
            <dd>{lyricsDiag?.matchNote || '—'}</dd>
          </div>
          <div>
            <dt>Position</dt>
            <dd>{fmtMs(lyricsDiag?.positionMs ?? clockSnap?.positionMs)}</dd>
          </div>
          <div>
            <dt>Offset utilisateur</dt>
            <dd>{lyricsDiag?.userOffsetMs ?? 0} ms</dd>
          </div>
          <div>
            <dt>Suivi</dt>
            <dd>{lyricsDiag?.timelineReliable ? 'horloge fiable' : 'timeline indisponible'}</dd>
          </div>
        </dl>
        <button type="button" className="atm-btn" onClick={() => setDevDiag((v) => !v)}>
          {devDiag ? 'Masquer diag développeur' : 'Diag développeur'}
        </button>
        {devDiag && lyricsDiag ? (
          <pre className="atm-diag-pre">
            {JSON.stringify(
              {
                idx: lyricsDiag.expectedIndex,
                rendered: lyricsDiag.renderedIndex,
                reason: lyricsDiag.reason,
                presentDelayMs: lyricsDiag.presentDelayMs,
                cancelled: lyricsDiag.cancelledTransitions,
                clock: clockSnap
                  ? {
                      native: clockSnap.nativePositionMs,
                      est:
                        clockSnap.positionMs != null ? Math.round(clockSnap.positionMs) : null,
                      event: clockSnap.lastEvent,
                      age: clockSnap.snapshotAgeMs
                    }
                  : null
              },
              null,
              2
            )}
          </pre>
        ) : null}
      </div>
    </section>
  );
}
