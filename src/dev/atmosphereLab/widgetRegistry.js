/**
 * Widget Engine A2 — registre universel (SPEC §11.3).
 * Valide avec les widgets Atmosphere ; placeholders A3 non branchés.
 */
import { WIDGET_TYPES } from './sceneSchema';

/** @type {Map<string, object>} */
const REGISTRY = new Map();

export function registerWidgetType(def) {
  if (!def?.id) throw new Error('widget id required');
  REGISTRY.set(def.id, {
    id: def.id,
    label: def.label || def.id,
    capabilities: def.capabilities || [],
    params: def.params || {},
    sizes: def.sizes || ['compact', 'standard', 'extended'],
    variants: def.variants || ['default'],
    visualProps: def.visualProps || ['x', 'y', 'w', 'h', 'opacity', 'zIndex'],
    dataSources: def.dataSources || [],
    authRequirements: def.authRequirements || [],
    interactions: def.interactions || [],
    states: def.states || ['ready', 'empty', 'loading', 'error'],
    consumeProfile: def.consumeProfile || 'light',
    visibilityRules: def.visibilityRules || [],
    demoOnly: Boolean(def.demoOnly),
    multiInstance: def.multiInstance !== false
  });
}

export function getWidgetType(id) {
  return REGISTRY.get(id) || null;
}

export function listWidgetTypes({ includeDemo = true } = {}) {
  return [...REGISTRY.values()].filter((w) => includeDemo || !w.demoOnly);
}

export function createWidgetInstance(typeId, overrides = {}) {
  const t = getWidgetType(typeId);
  if (!t) throw new Error(`unknown widget ${typeId}`);
  return {
    instanceId: overrides.instanceId || `${typeId}-${Math.random().toString(36).slice(2, 8)}`,
    typeId,
    variant: overrides.variant || t.variants[0],
    size: overrides.size || 'standard',
    props: { ...(overrides.props || {}) },
    visual: {
      x: 0.5,
      y: 0.5,
      w: 0.25,
      h: 0.2,
      ...(overrides.visual || {})
    }
  };
}

/** Bootstrap Atmosphere + placeholders A3 / A4 unlock */
export function bootstrapAtmosphereWidgets() {
  for (const def of Object.values(WIDGET_TYPES)) {
    registerWidgetType({
      ...def,
      params: {},
      dataSources: def.id === 'player' || def.id === 'lyrics' || def.id === 'coverFlow' ? ['gsmtc'] : [],
      authRequirements:
        def.id === 'player' ? ['media.control'] : def.id === 'lyrics' ? ['lyrics.external.optional'] : [],
      interactions:
        def.id === 'player'
          ? ['play', 'pause', 'next', 'previous', 'seek']
          : def.id === 'unlockButton'
            ? ['unlock', 'keyboard', 'swipe']
            : [],
      consumeProfile: def.id === 'edge' || def.id === 'background' ? 'medium' : 'light'
    });
  }
}

bootstrapAtmosphereWidgets();
