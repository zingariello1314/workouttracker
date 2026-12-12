import { describe, expect, it } from 'vitest';
import {
  buildPreferredAtmosphereLabUrl,
  describeAtmosphereOrigin,
  maybeRedirectAtmosphereLabToPreferredOrigin,
  siblingLoopbackOrigin
} from './atmosphereOrigin';

describe('atmosphereOrigin DATA-03/04', () => {
  it('détecte 127.0.0.1 comme loopback non préféré', () => {
    const info = describeAtmosphereOrigin({
      origin: 'http://127.0.0.1:3001',
      hostname: '127.0.0.1',
      port: '3001',
      href: 'http://127.0.0.1:3001/?atmosphereLab=1',
      protocol: 'http:'
    });
    expect(info.isLoopback).toBe(true);
    expect(info.matchesPreferred).toBe(false);
  });

  it('redirige 127 → localhost sauf opt-out', () => {
    const calls = [];
    const loc = {
      hostname: '127.0.0.1',
      port: '3001',
      protocol: 'http:',
      pathname: '/',
      search: '?atmosphereLab=1',
      hash: '',
      href: 'http://127.0.0.1:3001/?atmosphereLab=1',
      replace(href) {
        calls.push(href);
      }
    };
    expect(maybeRedirectAtmosphereLabToPreferredOrigin(loc)).toBe(true);
    expect(calls[0]).toContain('http://localhost:3001/?atmosphereLab=1');
  });

  it('respecte atmosphereOrigin=keep', () => {
    const loc = {
      hostname: '127.0.0.1',
      port: '3001',
      protocol: 'http:',
      pathname: '/',
      search: '?atmosphereLab=1&atmosphereOrigin=keep',
      hash: '',
      href: 'http://127.0.0.1:3001/?atmosphereLab=1&atmosphereOrigin=keep',
      replace() {
        throw new Error('should not redirect');
      }
    };
    expect(maybeRedirectAtmosphereLabToPreferredOrigin(loc)).toBe(false);
  });

  it('construit URL préférée et sibling', () => {
    const loc = {
      hostname: '127.0.0.1',
      port: '3001',
      protocol: 'http:',
      pathname: '/',
      search: '?atmosphereLab=1',
      hash: '',
      href: 'http://127.0.0.1:3001/?atmosphereLab=1',
      origin: 'http://127.0.0.1:3001'
    };
    expect(siblingLoopbackOrigin(loc)).toBe('http://localhost:3001');
    expect(buildPreferredAtmosphereLabUrl(loc)).toBe('http://localhost:3001/?atmosphereLab=1');
  });
});
