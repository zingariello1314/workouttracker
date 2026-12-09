import { describe, expect, it } from 'vitest';
import {
  GARMIN_CALENDAR_STATUS,
  garminDataLoadedFromStatus,
  garminPayloadPresent,
  nextGarminCalendarStatus
} from '../garminCalendarLoadStatus.js';

describe('garminCalendarLoadStatus — contrat calendrier', () => {
  it('db non prête reste pending (pas de faux « chargé » après délai)', () => {
    const s = nextGarminCalendarStatus(null, 'db_not_ready');
    expect(s).toBe(GARMIN_CALENDAR_STATUS.PENDING);
    expect(garminDataLoadedFromStatus(s)).toBe(false);
  });

  it('peek / load avec métriques → ready', () => {
    const data = { dailyMetrics: { '2026-12-01': { steps: 1000 } }, activities: {} };
    expect(garminPayloadPresent(data)).toBe(true);
    expect(nextGarminCalendarStatus('pending', 'load_ok', data)).toBe(
      GARMIN_CALENDAR_STATUS.READY
    );
    expect(garminDataLoadedFromStatus(GARMIN_CALENDAR_STATUS.READY)).toBe(true);
  });

  it('load vide → empty (settled, pas pending)', () => {
    const empty = { activities: { swimming: [], jumpRope: [], cardio: [] }, dailyMetrics: {} };
    expect(garminPayloadPresent(empty)).toBe(false);
    const s = nextGarminCalendarStatus('pending', 'load_ok', empty);
    expect(s).toBe(GARMIN_CALENDAR_STATUS.EMPTY);
    expect(garminDataLoadedFromStatus(s)).toBe(true);
  });

  it('erreur → error settled', () => {
    const s = nextGarminCalendarStatus('pending', 'load_error');
    expect(s).toBe(GARMIN_CALENDAR_STATUS.ERROR);
    expect(garminDataLoadedFromStatus(s)).toBe(true);
  });

  it('arrivée tardive cache_notify enrichit après empty', () => {
    const late = {
      dailyMetrics: { '2026-12-09': { steps: 5000 } },
      activities: { swimming: [], jumpRope: [], cardio: [] }
    };
    const s = nextGarminCalendarStatus(
      GARMIN_CALENDAR_STATUS.EMPTY,
      'cache_notify',
      late
    );
    expect(s).toBe(GARMIN_CALENDAR_STATUS.READY);
  });

  it('init avec peek null → pending', () => {
    expect(nextGarminCalendarStatus(null, 'init', null)).toBe(
      GARMIN_CALENDAR_STATUS.PENDING
    );
  });
});
