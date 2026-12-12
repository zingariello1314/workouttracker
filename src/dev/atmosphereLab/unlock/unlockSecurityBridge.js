/**
 * Pont minimal apparence → sécurité App Lock.
 * N’implémente aucun second store de codes.
 */

/**
 * Cartographie audit R016 — fonctions historiques vs point Atmosphere.
 * (Document vivant consommé par le rapport / diagnostics.)
 */
export const UNLOCK_AUDIT_MAP = [
  {
    fn: 'Welcome Gate',
    impl: 'HomePage + useWelcomeGateSignals + onUnlockHomeWelcome',
    atm: 'UnlockButton Mode A / navigateToMomentumHome',
    rule: 'Destination accueil + event momentum:home-unlocked'
  },
  {
    fn: 'App Lock gate UI',
    impl: 'AppLockGate → LockScreen',
    atm: 'Atmosphere expérimental (flag réversible) — ne remplace pas encore en prod',
    rule: 'UNLOCK-16 activation réversible'
  },
  {
    fn: 'Vérification code',
    impl: 'AppLockContext.unlockWithCode + hashPassword/verifyPassword',
    atm: 'UnlockPinPanel → unlockWithCode uniquement',
    rule: 'UNLOCK-01 / UNLOCK-13 — pas de second PIN'
  },
  {
    fn: 'Stockage code',
    impl: 'appLockStorage.getAppLockRecord / saveAppLockRecord (IndexedDB)',
    atm: 'Aucun — unlockAppearanceStore scrubbe code/hash/salt',
    rule: 'Jamais dans scènes / prefs graphiques'
  },
  {
    fn: 'Modes PIN',
    impl: 'mode pin4 | pin6 | alphanumeric | disabled',
    atm: 'Lit record.mode ; UI s’adapte',
    rule: 'UNLOCK-03 / UNLOCK-04'
  },
  {
    fn: 'Tentatives / lockout',
    impl: 'failedAttempts + lockoutUntil dans AppLockContext',
    atm: 'Affiche lockoutRemainingMs / shakeToken',
    rule: 'Règles historiques préservées'
  },
  {
    fn: 'Idle / background lock',
    impl: 'idleMinutes + lockOnBackground dans AppLockProvider',
    atm: 'Réglages via AppLockSettingsPanel (lien Studio)',
    rule: 'Pas de duplication de config'
  },
  {
    fn: 'lockNow / privacy',
    impl: 'lockNow + privacyLock host + events momentum:app-locked',
    atm: 'Non réimplémenté — réutilise provider',
    rule: 'UNLOCK-14 confidentialité'
  },
  {
    fn: 'Récupération',
    impl: 'LockForgotRecovery + email / mot de passe compte',
    atm: 'Hors Unlock Studio — lien paramètres',
    rule: 'UNLOCK-05 subtilités'
  },
  {
    fn: 'Destination Déverrouiller',
    impl: 'Welcome → home ; AppLock → setIsLocked(false)',
    atm: 'navigateToMomentumHome → `/`',
    rule: 'UNLOCK-02'
  },
  {
    fn: 'Auth compte',
    impl: 'AuthProvider / AuthPage',
    atm: 'Mode C — onRequireAuth, distinct du PIN',
    rule: 'PIN ≠ auth compte'
  },
  {
    fn: 'Accès de secours',
    impl: 'N/A historique (bouton toujours visible LockScreen)',
    atm: 'emergencyUnlockAccess + chrome Atmosphere',
    rule: 'UNLOCK-09'
  }
];

export function summarizeUnlockAudit() {
  return {
    generatedAt: new Date().toISOString(),
    rows: UNLOCK_AUDIT_MAP,
    principles: [
      'Une seule base de codes (appLockStorage)',
      'Apparence isolée (unlockAppearanceStore)',
      'Destination accueil `/`',
      'Activation A4 réversible (flags query / localStorage)',
      'Aperçus sans vrai PIN'
    ]
  };
}
