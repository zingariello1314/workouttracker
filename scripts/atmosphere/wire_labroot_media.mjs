/**
 * Wire AtmosphereLabRoot to media/audio hooks.
 * Hook call order: after pageVisible + pack; before LOAD-09 (uses bridgeStatus/selected).
 */
import fs from 'fs';

const path = 'src/dev/atmosphereLab/AtmosphereLabRoot.jsx';
let s = fs.readFileSync(path, 'utf8');

if (s.includes('useAtmosphereMediaBridge')) {
  console.log('already wired');
  process.exit(0);
}

s = s.replace(
  `import {
  createPlaybackClock,
  startClockTicker,
  trackGeneration,
  PLAYBACK_CLOCK_REVISION
} from './playbackClock';
import {
  connectAudioFeatures,
  connectMediaBridge,
  sendMediaCommand,
  setAudioConsent,
  setControlConsent,
  preferSession,
  refreshMediaSnapshot,
  getAtmosphereApiBase,
  ensureLabSession,
  getLabToken
} from './mediaBridgeClient';
`,
  `import { trackGeneration } from './playbackClock';
import { preferSession, refreshMediaSnapshot } from './mediaBridgeClient';
import { useAtmosphereAudioCapture } from './media/useAtmosphereAudioCapture';
import { useAtmosphereMediaBridge } from './media/useAtmosphereMediaBridge';
`
);

s = s.replace(
  `import {
  loadMediaControlPreference,
  saveMediaControlPreference
} from './mediaControlPrefs';
`,
  ''
);

s = s.replace(
  `import {
  appFamilyFromSourceId,
  diagnoseMediaLink,
  loadMediaConnectionPrefs,
  MEDIA_POLICIES,
  saveMediaConnectionPrefs
} from './mediaConnectionPrefs';
`,
  `import { MEDIA_POLICIES, saveMediaConnectionPrefs } from './mediaConnectionPrefs';
`
);

// Remove owned state: snapshot … mediaHealRef
{
  const a = s.indexOf('  const [snapshot, setSnapshot] = useState(null);');
  const b = s.indexOf('  const mediaHealRef = useRef(false);');
  if (a < 0 || b < 0) throw new Error('state block missing');
  const bEnd = s.indexOf('\n', b) + 1;
  s = `${s.slice(0, a)}  /* media+audio state → hooks */\n${s.slice(bEnd)}`;
}

// Remove owned refs: bridgeRef, audioRef, clockRef, trackKeyRef, audioConsentRef
s = s.replace(/  const bridgeRef = useRef\(null\);\n/, '');
s = s.replace(/  const audioRef = useRef\(null\);\n/, '');
s = s.replace(/  const clockRef = useRef\(createPlaybackClock\(\)\);\n/, '');
s = s.replace(/  const trackKeyRef = useRef\(''\);\n/, '');
s = s.replace(/  const audioConsentRef = useRef\(false\);\n/, '');

// Remove early selected/mode — hooks provide them; keep scene
s = s.replace(
  `  const scene = getActiveScene(pack);
  const selected = snapshot?.selected || null;
  const mode = snapshot?.mode || bridgeStatus;

`,
  `  const scene = getActiveScene(pack);

`
);

// Insert hooks before LOAD-09 (needs snapshot/bridge/selected)
{
  const load = s.indexOf('  // LOAD-09 — après déclaration bridgeStatus');
  if (load < 0) throw new Error('LOAD-09 missing');
  const hooks = `  const labFlags = pack.labFlags || {};

  const {
    audioAllowed,
    audioLevel,
    audioBands,
    audioStatusLabel,
    toggleAudioConsent
  } = useAtmosphereAudioCapture({
    pageVisible,
    simAudio: Boolean(labFlags.simAudio)
  });

  const {
    snapshot,
    setSnapshot,
    bridgeStatus,
    controlAllowed,
    lastCommandError,
    coverHistory,
    setCoverHistory,
    clockSnap,
    clockRef,
    mediaPrefs,
    setMediaPrefs,
    mediaStudioOpen,
    setMediaStudioOpen,
    selected,
    mode,
    isLive,
    onCommand,
    toggleConsent
  } = useAtmosphereMediaBridge({
    forceMock: Boolean(labFlags.forceMock),
    pageVisible,
    editMode,
    audioAllowed
  });

`;
  s = s.slice(0, load) + hooks + s.slice(load);
}

// Remove duplicate flags / isLive
s = s.replace(/\n  const isLive = mode === 'live' \|\| mode === 'live-poll';\n/, '\n');
s = s.replace(
  /\n  const flags = pack\.labFlags \|\| \{\};\n/,
  `\n  const flags = labFlags;\n`
);

// Remove media bridge effect block through clock __ATM_CLOCK__ effect (before audio consent)
{
  const m = s.indexOf('  // Media bridge — indépendant de saveScenePack / dirty');
  const a = s.indexOf('  // Audio: stop native on hide; restart on show if consent');
  if (m < 0 || a < 0) throw new Error(`effects missing m=${m} a=${a}`);
  s = `${s.slice(0, m)}  /* media bridge + clock → useAtmosphereMediaBridge */\n\n${s.slice(a)}`;
}

// Remove audio effects through end of audio useEffect (before Palette comment)
{
  const a = s.indexOf('  // Audio: stop native on hide; restart on show if consent');
  const p = s.indexOf('  // Palette / wallpaper catalog');
  if (a < 0 || p < 0) throw new Error(`audio effects missing a=${a} p=${p}`);
  s = `${s.slice(0, a)}  /* audio capture → useAtmosphereAudioCapture */\n\n${s.slice(p)}`;
}

// Remove onCommand + restore pref + toggleConsent + toggleAudioConsent (hooks own them)
{
  const oc = s.indexOf('  const onCommand = async (command, seekMs = null) => {');
  const cs = s.indexOf('  const changeScene = (nextScene) => {');
  if (oc < 0 || cs < 0) throw new Error(`command block missing oc=${oc} cs=${cs}`);
  // Also removes restore effect + toggles between onCommand and changeScene
  s = `${s.slice(0, oc)}  /* onCommand / consents → media+audio hooks */\n\n${s.slice(cs)}`;
}

fs.writeFileSync(path, s);
console.log('LabRoot wired, lines', s.split(/\r?\n/).length);

// Sanity
const checks = [
  'useAtmosphereMediaBridge',
  'useAtmosphereAudioCapture',
  'toggleAudioConsent',
  'toggleConsent',
  'onCommand',
  'clockSnap',
  'coverHistory',
  'setCoverHistory'
];
for (const c of checks) {
  if (!s.includes(c)) console.error('MISSING', c);
}
if (s.includes('createPlaybackClock')) console.error('leftover createPlaybackClock');
if (s.includes('connectMediaBridge')) console.error('leftover connectMediaBridge');
if (s.includes('connectAudioFeatures')) console.error('leftover connectAudioFeatures');
