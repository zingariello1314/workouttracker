import React from 'react';

/**
 * Miniatures distinctives de la bibliothèque Studio.
 * Schémas visuels identifiables par famille — pas le moteur live (pas de WebGL / vidéo / capture).
 */
export default function WidgetLibraryThumb({ widgetId }) {
  return (
    <span className="atm-lib-thumb" data-widget={widgetId} aria-hidden="true">
      {widgetId === 'clock' ? (
        <span className="atm-lib-art atm-lib-art-clock">
          <b>23</b>
          <i>:</i>
          <b>45</b>
        </span>
      ) : null}
      {widgetId === 'date' ? <span className="atm-lib-art atm-lib-art-date">MER. 23 DÉC.</span> : null}
      {widgetId === 'player' ? (
        <span className="atm-lib-art atm-lib-art-player">
          <em />
          <span>
            <strong>Titre</strong>
            <small>Artiste</small>
          </span>
          <u>▶</u>
        </span>
      ) : null}
      {widgetId === 'lyrics' ? (
        <span className="atm-lib-art atm-lib-art-lyrics">
          <small>ligne précédente</small>
          <strong>ligne active</strong>
          <small>ligne suivante</small>
        </span>
      ) : null}
      {widgetId === 'coverFlow' ? (
        <span className="atm-lib-art atm-lib-art-cover">
          <i />
          <i />
          <i />
        </span>
      ) : null}
      {widgetId === 'edge' ? <span className="atm-lib-art atm-lib-art-edge" /> : null}
      {widgetId === 'background' ? <span className="atm-lib-art atm-lib-art-bg" /> : null}
      {widgetId === 'calendar' ? (
        <span className="atm-lib-art atm-lib-art-cal">
          {Array.from({ length: 14 }, (_, n) => (
            <i key={n} data-on={n % 3 === 0 ? '1' : '0'} />
          ))}
        </span>
      ) : null}
      {widgetId === 'sessionToday' ? (
        <span className="atm-lib-art atm-lib-art-session">
          <strong>Séance</strong>
          <small>3 / 4</small>
        </span>
      ) : null}
      {widgetId === 'challenges' ? (
        <span className="atm-lib-art atm-lib-art-qq">
          <b>QQ</b>
          <small>série</small>
        </span>
      ) : null}
      {widgetId === 'gtg' ? (
        <span className="atm-lib-art atm-lib-art-gtg">
          <b>GTG</b>
          <small>+12</small>
        </span>
      ) : null}
      {widgetId === 'unlockButton' ? <span className="atm-lib-art atm-lib-art-unlock">⌂</span> : null}
    </span>
  );
}
