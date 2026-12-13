# R026 AXE 2 — notes

## NO_ACCOUNT_PASSWORD (auth serveur)

**Cause :** `upsertServerUserLocally` laisse `passwordSalt`/`passwordHash` vides ; `resetAppLockWithMainAccountPassword` exigeait un hash local.

**Fix :** si pas de hash local et `isServerAuthMode()`, réauth via `serverLogin({ username, password })` puis `setNewCode`. Aucun secret compte écrit en IDB.

Fichier : `src/context/AppLockContext.jsx` · message UI `LockForgotRecovery.jsx`.

## Bouton transversal absent (return-previous-screen)

**Pistes :** montage exclu `auth` ; scripts forcent `setActiveTab('today')` ; flags query/LS.

**Fix :**
- Montage si `activeTab !== 'pricing'` et pas `(auth && !isAuthenticated)` — home/today inclus.
- `refreshEnabled` + `data-atm-transversal` + `window.__ATM_TRANSVERSAL_REFRESH__` pour sondes.

Fichiers : `App.jsx`, `AtmosphereTransversalEntry.jsx`.

## Rejeu preuve

```bash
R025_ORIGIN=http://127.0.0.1:3001 node scripts/atmosphere/r025_applock_matrix.mjs
```

Attendu : recovery password ≠ NO_ACCOUNT_PASSWORD sous auth serveur ; `return-previous-screen` trouve `[data-testid=atm-transversal-entry]`.
