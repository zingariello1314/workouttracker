import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { catalogItemsForStudio, filterWallpapers, loadWallpaperCatalog } from './wallpaperCatalog';

/**
 * Wallpaper Studio — catalogue indexé sur wallpaper-bank (Paramètres / accueil)
 * + rotation, likes, filtres, aperçu grand format, fonds animés.
 */
export default function WallpaperStudioPanel({ background, onPatch }) {
  const { currentUser } = useAuth();
  const [catalog, setCatalog] = useState({ items: [], themes: [], count: 0 });
  const [query, setQuery] = useState('');
  const [theme, setTheme] = useState('all');
  const [kind, setKind] = useState('all');
  const [rotationFilter, setRotationFilter] = useState('all');
  const [preview, setPreview] = useState(null);
  const [liked, setLiked] = useState(() => new Set(background?.likedIds || []));

  const mediaIds = background?.mediaIds || ['w201'];
  const rotationSet = useMemo(() => new Set(mediaIds), [mediaIds]);

  useEffect(() => {
    let cancelled = false;
    loadWallpaperCatalog({ userId: currentUser?.id || null }).then((c) => {
      if (!cancelled) setCatalog(c);
    });
    return () => {
      cancelled = true;
    };
  }, [currentUser?.id]);

  useEffect(() => {
    setLiked(new Set(background?.likedIds || []));
  }, [background?.likedIds]);

  const studioItems = useMemo(() => catalogItemsForStudio(catalog.items), [catalog.items]);

  const filtered = useMemo(
    () =>
      filterWallpapers(studioItems, {
        theme,
        query,
        rotationIds: rotationSet,
        rotationFilter,
        kind
      }),
    [studioItems, theme, query, rotationSet, rotationFilter, kind]
  );

  const toggleRotation = (id) => {
    const next = new Set(mediaIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    const list = [...next];
    onPatch({
      mediaIds: list.length ? list : [id],
      mode: list.length > 1 ? background?.mode || 'rotate' : list.length === 1 ? 'fixed' : background?.mode
    });
  };

  const toggleLike = (id, e) => {
    e?.stopPropagation?.();
    const next = new Set(liked);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setLiked(next);
    onPatch({ likedIds: [...next] });
  };

  const themes = useMemo(() => {
    const set = new Set(catalog.themes || []);
    for (const it of catalog.items || []) if (it.theme) set.add(it.theme);
    return ['all', ...[...set].sort()];
  }, [catalog]);

  return (
    <section className="atm-studio-section">
      <h3>Bibliothèque des fonds</h3>
      <p className="atm-field-hint">
        {studioItems.length || '…'} médias · banque images{' '}
        {catalog.sources?.bankImages ?? '…'} · vidéos welcome {catalog.sources?.welcomeVideos ?? '…'}
        {catalog.sources?.personal ? ` · fonds personnels ${catalog.sources.personal}` : ''}.
        Catalogue commun avec Paramètres → Images d&apos;accueil. Le fond actif Atmosphere reste
        indépendant du fond d&apos;accueil Momentum.
      </p>

      <div className="atm-wallpaper-toolbar">
        <input
          className="atm-select"
          type="search"
          placeholder="Rechercher…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Rechercher un fond"
        />
        <FieldSelect
          label="Thème"
          value={theme}
          onChange={setTheme}
          options={themes.map((t) => [t, t === 'all' ? 'Tous les thèmes' : t])}
        />
        <FieldSelect
          label="Type"
          value={kind}
          onChange={setKind}
          options={[
            ['all', 'Tous'],
            ['images', 'Images'],
            ['videos', 'Vidéos'],
            ['animated', 'Animés']
          ]}
        />
        <FieldSelect
          label="Rotation"
          value={rotationFilter}
          onChange={setRotationFilter}
          options={[
            ['all', 'Toutes'],
            ['in', 'En rotation'],
            ['out', 'Hors rotation']
          ]}
        />
      </div>

      <div className="atm-chip-row">
        <span className="atm-badge">{mediaIds.length} en rotation</span>
        <span className="atm-badge">{liked.size} favoris</span>
        <button
          type="button"
          className="atm-chip"
          onClick={() => onPatch({ mediaIds: [...liked].length ? [...liked] : mediaIds })}
          disabled={!liked.size}
        >
          Rotation = favoris
        </button>
      </div>

      <div className="atm-wallpaper-grid" data-testid="atm-wallpaper-grid">
        {filtered.map((m) => {
          const on = rotationSet.has(m.id);
          const thumb = m.thumb || (m.type === 'image' ? m.src : null);
          return (
            <button
              key={m.id}
              type="button"
              data-on={on ? '1' : '0'}
              data-liked={liked.has(m.id) ? '1' : '0'}
              className="atm-wall-thumb"
              style={thumb ? { backgroundImage: `url(${thumb})` } : undefined}
              title={`${m.label} · ${m.type}`}
              onClick={() => {
                onPatch({ mediaIds: [m.id], mode: 'fixed' });
              }}
              onDoubleClick={() => setPreview(m)}
            >
              <span className="atm-wall-caption">
                <strong>{m.label}</strong>
                <small>
                  {m.type}
                  {on ? ' · rotation' : ''}
                </small>
              </span>
              <span
                role="presentation"
                className="atm-wall-actions"
                style={{ position: 'absolute', top: 4, left: 4, display: 'flex', gap: 4 }}
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  className="atm-chip"
                  style={{ padding: '2px 6px', fontSize: 10 }}
                  onClick={(e) => toggleLike(m.id, e)}
                  aria-label="Favori"
                >
                  {liked.has(m.id) ? '♥' : '♡'}
                </button>
                <button
                  type="button"
                  className="atm-chip"
                  style={{ padding: '2px 6px', fontSize: 10 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleRotation(m.id);
                  }}
                >
                  {on ? 'Retirer' : 'Rotation'}
                </button>
                <button
                  type="button"
                  className="atm-chip"
                  style={{ padding: '2px 6px', fontSize: 10 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setPreview(m);
                  }}
                >
                  Grand
                </button>
              </span>
            </button>
          );
        })}
      </div>

      <label className="atm-field">
        <span className="atm-field-label">Mode rotation</span>
        <select
          className="atm-select"
          value={background?.mode || 'fixed'}
          onChange={(e) => onPatch({ mode: e.target.value })}
        >
          <option value="fixed">Fixe</option>
          <option value="rotate">Séquentiel</option>
          <option value="shuffle">Aléatoire</option>
        </select>
      </label>

      <label className="atm-field">
        <span className="atm-field-label">Intervalle (s) — 0 = manuel / musique</span>
        <input
          className="atm-select"
          type="number"
          min={0}
          max={3600}
          step={5}
          value={background?.rotationSec || 0}
          onChange={(e) => onPatch({ rotationSec: Number(e.target.value) || 0 })}
        />
      </label>

      <label className="atm-field">
        <span className="atm-field-label">Changement</span>
        <select
          className="atm-select"
          value={background?.advancePolicy || 'interval'}
          onChange={(e) => onPatch({ advancePolicy: e.target.value })}
        >
          <option value="interval">Intervalle seul</option>
          <option value="click">Au clic sur le fond</option>
          <option value="track">À chaque musique</option>
          <option value="click-or-track">Clic ou musique</option>
        </select>
      </label>

      <label className="atm-field">
        <span className="atm-field-label">Pendant la musique</span>
        <select
          className="atm-select"
          value={background?.musicPolicy || 'keep'}
          onChange={(e) => onPatch({ musicPolicy: e.target.value })}
        >
          <option value="keep">Conserver</option>
          <option value="cover">Pochette</option>
          <option value="musicDistinct">Fond distinct</option>
          <option value="generative">Génératif</option>
          <option value="collection">Collection dédiée</option>
        </select>
      </label>

      <label className="atm-field">
        <span className="atm-field-label">Pause</span>
        <select
          className="atm-select"
          value={background?.pausePolicy || 'keep'}
          onChange={(e) => onPatch({ pausePolicy: e.target.value })}
        >
          <option value="keep">Conserver</option>
          <option value="dim">Assombrir</option>
          <option value="revert">Retour habituel</option>
        </select>
      </label>

      <details className="atm-inspect-section">
        <summary>Apparence du fond</summary>
        <label className="atm-field">
          <span className="atm-field-label">Ajustement</span>
          <select
            className="atm-select"
            value={background?.fit === 'contain' ? 'contain' : 'cover'}
            onChange={(e) => onPatch({ fit: e.target.value })}
          >
            <option value="cover">Remplir</option>
            <option value="contain">Contenir</option>
          </select>
        </label>
        <label className="atm-field">
          <span className="atm-field-label">Zoom — 1 = original</span>
          <input
            className="atm-select"
            type="number"
            min={0.5}
            max={2}
            step={0.05}
            value={background?.zoom ?? 1}
            onChange={(e) => onPatch({ zoom: Number(e.target.value) })}
          />
        </label>
        <label className="atm-field">
          <span className="atm-field-label">Flou (px) — 0 = aucun</span>
          <input
            className="atm-select"
            type="number"
            min={0}
            max={32}
            step={1}
            value={background?.blur ?? 0}
            onChange={(e) => onPatch({ blur: Number(e.target.value) })}
          />
        </label>
        <label className="atm-field">
          <span className="atm-field-label">Assombrissement — 0 = aucun</span>
          <input
            className="atm-select"
            type="number"
            min={0}
            max={1}
            step={0.05}
            value={background?.dim ?? 0}
            onChange={(e) => onPatch({ dim: Number(e.target.value) })}
          />
        </label>
        <label className="atm-field">
          <span className="atm-field-label">Opacité — 1 = plein</span>
          <input
            className="atm-select"
            type="number"
            min={0}
            max={1}
            step={0.05}
            value={background?.opacity ?? 1}
            onChange={(e) => onPatch({ opacity: Number(e.target.value) })}
          />
        </label>
        <label className="atm-field">
          <span className="atm-field-label">Voile de lisibilité</span>
          <button
            type="button"
            className="atm-chip"
            data-on={background?.showVeil !== false ? '1' : '0'}
            onClick={() => onPatch({ showVeil: background?.showVeil === false })}
          >
            {background?.showVeil !== false ? 'Actif' : 'Masqué'}
          </button>
        </label>
      </details>

      {preview ? (
        <div className="atm-wall-preview" role="dialog" aria-modal="true" aria-label="Aperçu fond">
          <div className="atm-wall-preview-card">
            <div
              className="atm-wall-preview-media"
              style={
                preview.type === 'image' && (preview.src || preview.thumb)
                  ? { backgroundImage: `url(${preview.src || preview.thumb})` }
                  : undefined
              }
            >
              {preview.type === 'video' && preview.src ? (
                <video src={preview.src} autoPlay muted loop playsInline />
              ) : null}
              {preview.type === 'animated' ? (
                <div style={{ padding: 24, color: 'inherit' }}>Canvas animé (aperçu live sur la scène)</div>
              ) : null}
              {preview.type === 'cover' ? (
                <div style={{ padding: 24 }}>Pochette musicale runtime</div>
              ) : null}
            </div>
            <strong>{preview.label}</strong>
            <small>
              {preview.theme} · {preview.type} · {preview.id}
            </small>
            <div className="atm-chip-row">
              <button type="button" className="atm-btn atm-btn-primary" onClick={() => toggleRotation(preview.id)}>
                {rotationSet.has(preview.id) ? 'Retirer de la rotation' : 'Ajouter à la rotation'}
              </button>
              <button type="button" className="atm-btn" onClick={(e) => toggleLike(preview.id, e)}>
                {liked.has(preview.id) ? 'Retirer favori' : 'Favori'}
              </button>
              <button
                type="button"
                className="atm-btn"
                onClick={() => {
                  onPatch({ mediaIds: [preview.id], mode: 'fixed' });
                  setPreview(null);
                }}
              >
                Utiliser seul
              </button>
              <button type="button" className="atm-btn" onClick={() => setPreview(null)}>
                Fermer
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function FieldSelect({ label, value, onChange, options }) {
  return (
    <label className="atm-field">
      <span className="atm-field-label">{label}</span>
      <select className="atm-select" value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map(([id, text]) => (
          <option key={id} value={id}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}
