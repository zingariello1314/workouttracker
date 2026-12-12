import React from 'react';
import { Info } from 'lucide-react';
import {
  JUSTIFICATION_ICONS,
  JUSTIFICATION_LABELS,
  JUSTIFICATION_REASONS,
  SCOREBOOK_JUSTIFICATION_HUE
} from '../../utils/dayJustificationUtils';
import { CALENDAR_GTG_STRIPE_COLOR } from '../../utils/calendarGtgDay';
import { CALENDAR_PHYSICAL_ACTIVITY_COLOR } from '../../utils/calendarPhysicalActivityStripes';

const TRAIT_ROWS = [
  { key: 'o', label: 'Activités physiques', swatch: CALENDAR_PHYSICAL_ACTIVITY_COLOR },
  { key: 'e', label: 'Étirements', swatch: 'var(--csb-b-e)' },
  { key: 's', label: 'Sommeil', swatch: 'var(--csb-b-s)' },
  { key: 'g', label: 'Grease the Groove', swatch: CALENDAR_GTG_STRIPE_COLOR },
  { key: 'm', label: 'Garmin marche', swatch: 'var(--csb-b-m)' },
  { key: 'p', label: 'Pas', swatch: 'var(--csb-b-p)' }
];

const JUST_CHIPS = [
  JUSTIFICATION_REASONS.MALADIE,
  JUSTIFICATION_REASONS.FLEMME,
  JUSTIFICATION_REASONS.PAS_LE_TEMPS,
  JUSTIFICATION_REASONS.REPOS,
  JUSTIFICATION_REASONS.AUTRE
];

const EXPLAIN_BULLETS = [
  { kc: 'var(--csb-k1)', key: 'bulletLevel' },
  { kc: 'var(--csb-k2)', key: 'bulletLoad' },
  { kc: 'var(--csb-k3)', key: 'bulletGarmin' },
  { kc: 'var(--csb-k4)', key: 'bulletProgram' },
  { kc: 'var(--csb-k5)', key: 'bulletFeedback' },
  { kc: 'var(--csb-k7)', key: 'bulletVolumeRel' }
];

/**
 * Légende + facteurs de teinte (maquette « Ce qui colore une case ») — bas du calendrier année.
 */
export default function SportCalendarColorFactorsPanel({ t, volume7dKg, volumeAllKg }) {
  const fmt = (n) =>
    Math.round(Number(n) || 0).toLocaleString('fr-FR', { maximumFractionDigits: 0 });

  return (
    <section
      className="calendar-scorebook-panel calendar-scorebook-panel-pad calendar-scorebook-color-factors"
      data-testid="calendar-color-factors"
      aria-labelledby="calendar-why-title"
    >
      <h2
        id="calendar-why-title"
        className="calendar-scorebook-heading m-0 flex items-center gap-2 text-[clamp(1.35rem,2.2vw,1.85rem)]"
      >
        <Info className="h-5 w-5 shrink-0 text-[color:var(--csb-accent)]" aria-hidden />
        {t('calendar.heatmapIntensityFactors.title')}
      </h2>

      <div className="calendar-scorebook-why-top">
        <div>
          <h3>{t('calendar.heatmap.intensity', 'Intensité')}</h3>
          <div className="calendar-scorebook-why-int">
            <div className="calendar-scorebook-why-rest">
              <i />
              Sans données
            </div>
            <div className="calendar-scorebook-why-rest">
              <i className="calendar-scorebook-why-data" aria-hidden />
              Données sans séance
            </div>
            <div className="calendar-scorebook-why-rest">
              <i className="rj" />
              Repos
            </div>
            <div className="calendar-scorebook-why-ramp">
              <div className="calendar-scorebook-why-ramp-bar">
                {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                  <i key={n} className={`calendar-scorebook-ramp-cell lv${n}`}>
                    {n}
                  </i>
                ))}
              </div>
              <div className="calendar-scorebook-why-ramp-tk">
                <span>Léger</span>
                <span>Modéré</span>
                <span>Intense</span>
                <span>Extrême</span>
              </div>
            </div>
          </div>
        </div>

        <div>
          <h3>Traits sous les cases</h3>
          <div className="calendar-scorebook-traits">
            {TRAIT_ROWS.map((row) => (
              <span key={row.key}>
                <i style={{ '--csb-b': row.swatch }} />
                {row.label}
              </span>
            ))}
          </div>
        </div>

        <div>
          <h3>{t('calendar.legend.title', 'Légende des justifications')}</h3>
          <div className="calendar-scorebook-why-just">
            {JUST_CHIPS.map((reason) => (
              <span key={reason} style={{ '--csb-j': SCOREBOOK_JUSTIFICATION_HUE[reason] }}>
                {JUSTIFICATION_ICONS[reason]} {JUSTIFICATION_LABELS[reason]}
              </span>
            ))}
          </div>
          <p className="calendar-scorebook-why-hint">
            {t(
              'calendar.legend.description',
              'Cliquez sur un jour sans activité dans le calendrier pour le justifier.'
            )}
          </p>
        </div>
      </div>

      <div className="calendar-scorebook-explain">
        <div>
          <p>{t('calendar.heatmapIntensityFactors.intro')}</p>
          <ul>
            {EXPLAIN_BULLETS.map((b) => (
              <li key={b.key} style={{ '--csb-kc': b.kc }}>
                {t(`calendar.heatmapIntensityFactors.${b.key}`)}
              </li>
            ))}
          </ul>
        </div>
        <div className="calendar-scorebook-vol">
          <h3>{t('calendar.heatmapIntensityFactors.volumeHeading')}</h3>
          <div className="calendar-scorebook-vol-rows">
            <div>
              <span className="l">7 derniers jours</span>
              <span className="r">{fmt(volume7dKg)} kg×reps</span>
            </div>
            <div>
              <span className="l">Tout l&apos;historique (dédupliqué)</span>
              <span className="r">{fmt(volumeAllKg)} kg×reps</span>
            </div>
          </div>
          <small>{t('calendar.heatmapIntensityFactors.volumeDedupeNote')}</small>
        </div>
      </div>
    </section>
  );
}
