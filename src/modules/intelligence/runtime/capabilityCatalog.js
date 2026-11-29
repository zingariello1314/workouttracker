/**
 * Miroir local du catalogue de capacités — maturité ≠ disponibilité.
 * Les affirmations textuelles du modèle ne rendent pas une capacité « disponible ».
 */

export const MATURITY = Object.freeze({
  NOT_IMPLEMENTED: 0,
  UI_PREPARED: 1,
  LOCAL_INTERACTION: 2,
  WIRED: 3,
  CONSOLIDATED: 4,
});

/** Catalogue statique honnête pour les sept espaces (MA3-A). */
export const LOCAL_CAPABILITY_CATALOG = Object.freeze({
  schemaVersion: 1,
  capabilities: [
    {
      id: 'local_chat',
      maturity: MATURITY.LOCAL_INTERACTION,
      availability: 'depends_on_service',
      phase: 'MA2',
    },
    {
      id: 'browser_pairing',
      maturity: MATURITY.LOCAL_INTERACTION,
      availability: 'available',
      phase: 'MA3-A',
    },
    {
      id: 'seven_spaces_ui',
      maturity: MATURITY.LOCAL_INTERACTION,
      availability: 'available',
      phase: 'MA3-B',
      note: 'Sept espaces navigables ; validation artistique utilisateur ouverte',
    },
    {
      id: 'visual_lab',
      maturity: MATURITY.LOCAL_INTERACTION,
      availability: 'available',
      phase: 'MA3-B',
      note: 'Flux/Spectre/Constellation + presets persistés localement',
    },
    {
      id: 'voice_lab',
      maturity: MATURITY.UI_PREPARED,
      availability: 'unsupported',
      phase: 'MA6',
      note: 'Interface préparée — aucune synthèse',
    },
    {
      id: 'personality_profile',
      maturity: MATURITY.LOCAL_INTERACTION,
      availability: 'available',
      phase: 'MA3-C',
      note: 'Réglages locaux persistés ; non appliqués au moteur',
    },
    {
      id: 'persistent_works',
      maturity: MATURITY.NOT_IMPLEMENTED,
      availability: 'unsupported',
      phase: 'MA3 bis',
    },
    {
      id: 'sport_data_tools',
      maturity: MATURITY.NOT_IMPLEMENTED,
      availability: 'unsupported',
      phase: 'MA4',
    },
    {
      id: 'analytical_intelligence',
      maturity: MATURITY.NOT_IMPLEMENTED,
      availability: 'unsupported',
      phase: 'MA5',
    },
    {
      id: 'enriched_responses',
      maturity: MATURITY.NOT_IMPLEMENTED,
      availability: 'unsupported',
      phase: 'MA5 bis',
    },
    {
      id: 'voice',
      maturity: MATURITY.NOT_IMPLEMENTED,
      availability: 'unsupported',
      phase: 'MA6',
    },
    {
      id: 'actions',
      maturity: MATURITY.NOT_IMPLEMENTED,
      availability: 'unsupported',
      phase: 'MA7',
    },
    {
      id: 'personal_memory',
      maturity: MATURITY.NOT_IMPLEMENTED,
      availability: 'unsupported',
      phase: 'MA8',
    },
    {
      id: 'proactivity',
      maturity: MATURITY.NOT_IMPLEMENTED,
      availability: 'unsupported',
      phase: 'MA9',
    },
  ],
});

export function isAnnouncedAvailable(capId) {
  const cap = LOCAL_CAPABILITY_CATALOG.capabilities.find((c) => c.id === capId);
  return cap?.availability === 'available';
}
