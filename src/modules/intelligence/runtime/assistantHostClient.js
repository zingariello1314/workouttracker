/**
 * Client pont hôte MA3-C.1 — opérations prédéfinies uniquement (F0).
 * Jamais de jeton maître ; jamais de commande arbitraire.
 * Bearer Momentum obligatoire (sécurité pont hôte).
 */

import { getMomentumApiV1Base } from '../../../services/sync/fetchMomentumApiV1.js';
import { readServerTokens, serverRefresh, setServerTokens } from '../../../utils/serverAuthApi.js';

async function hostApi(method, path) {
  const base = getMomentumApiV1Base();
  const doFetch = (accessToken) => {
    const headers = { Accept: 'application/json' };
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
    return fetch(`${base}${path}`, {
      method,
      headers,
      credentials: 'omit',
    });
  };

  let { accessToken, refreshToken } = readServerTokens();
  let res = await doFetch(accessToken);
  // Renouvellement silencieux si access expiré — requis pour Démarrer/Arrêter Trinity.
  if (res.status === 401 && refreshToken) {
    try {
      const refreshed = await serverRefresh(refreshToken);
      const nextAccess = refreshed?.accessToken || refreshed?.access_token;
      const nextRefresh = refreshed?.refreshToken || refreshed?.refresh_token || refreshToken;
      if (nextAccess) {
        setServerTokens({ accessToken: nextAccess, refreshToken: nextRefresh });
        accessToken = nextAccess;
        res = await doFetch(accessToken);
      }
    } catch {
      /* conserve le 401 d'origine */
    }
  }
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
}

export function createAssistantHostClient() {
  return {
    status: () => hostApi('GET', '/api/v1/assistant-host/status'),
    start: () => hostApi('POST', '/api/v1/assistant-host/start'),
    stop: () => hostApi('POST', '/api/v1/assistant-host/stop'),
    pairChallenge: () => hostApi('POST', '/api/v1/assistant-host/pair-challenge'),
    privacyLock: () => hostApi('POST', '/api/v1/assistant-host/privacy-lock'),
    privacyUnlock: () => hostApi('POST', '/api/v1/assistant-host/privacy-unlock'),
  };
}
