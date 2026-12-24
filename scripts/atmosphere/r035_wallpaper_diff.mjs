/**
 * Diff catalogues Momentum accueil vs Atmosphere (fichiers publics + logique Studio).
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '../..');
const PROOF = join(ROOT, 'diagnostics/momentum-atmosphere');
mkdirSync(join(PROOF, 'proof'), { recursive: true });

const bank = JSON.parse(readFileSync(join(ROOT, 'public/wallpaper-bank/manifest.json'), 'utf8'));
const welcome = JSON.parse(readFileSync(join(ROOT, 'public/welcome-videos/manifest.json'), 'utf8'));

function fileInfo(rel) {
  const p = join(ROOT, 'public', rel.replace(/^\//, '').replace(/%20/g, ' '));
  const decoded = decodeURIComponent(rel.replace(/^\//, ''));
  const candidates = [
    join(ROOT, 'public', rel.replace(/^\//, '')),
    join(ROOT, 'public', decoded)
  ];
  for (const c of candidates) {
    if (existsSync(c)) {
      const st = statSync(c);
      return { path: c, bytes: st.size, lfsPointer: st.size > 0 && st.size < 500 };
    }
  }
  return { path: p, bytes: 0, missing: true };
}

const homepage = {
  images: (bank.images || []).map((i) => i.id),
  videos: (welcome.videos || []).map((v) => ({ id: v.id, src: v.src, name: v.name }))
};

const atmosphereBefore = {
  extraVideos: [
    { id: 'welcome-epic', src: '/welcome-videos/epic.mp4' },
    { id: 'welcome-ghibli', src: '/welcome-videos/epic.mp4', bug: 'alias pointed to epic' }
  ]
};

const atmosphereAfterVideos = [
  ...(welcome.videos || []).map((v) => ({ id: v.id, src: v.src, source: 'welcome' })),
  { id: 'welcome-epic', src: '/welcome-videos/epic.mp4', source: 'welcome-alias' },
  { id: 'welcome-ghibli', src: '/welcome-videos/ghibli%20style.mp4', source: 'welcome-alias' }
];

const videoAvailability = (welcome.videos || []).map((v) => ({
  id: v.id,
  src: v.src,
  ...fileInfo(v.src)
}));

const imageSampleMissing = [];
for (const img of bank.images || []) {
  const info = fileInfo(img.src);
  if (info.missing) imageSampleMissing.push(img.id);
}

const report = {
  mission: 'R035-WALLPAPER-DIFF',
  homepage: {
    imageCount: homepage.images.length,
    videoCount: homepage.videos.length,
    videoIds: homepage.videos.map((v) => v.id)
  },
  atmosphereBefore: {
    bankImagesShared: true,
    videoCountVisible: 2,
    ghibliMappedToEpic: true
  },
  atmosphereAfter: {
    welcomeCanonical: atmosphereAfterVideos.filter((v) => v.source === 'welcome').length,
    aliases: atmosphereAfterVideos.filter((v) => v.source === 'welcome-alias').length
  },
  onlyHomepageVideosBefore: homepage.videos
    .filter((v) => !['epic'].includes(v.name) && v.src !== '/welcome-videos/epic.mp4')
    .map((v) => v.id),
  commonImageIds: homepage.images,
  missingImagesOnDisk: imageSampleMissing,
  videoAvailability,
  independence: 'Catalogue shared; scene.background.mediaIds vs homepage collection remain separate stores',
  personalHomepageUploads: 'IndexedDB collection Momentum — not copied into Atmosphere scenes'
};

writeFileSync(join(PROOF, 'R035_WALLPAPER_CATALOG_DIFF.json'), JSON.stringify(report, null, 2));
console.log(
  JSON.stringify(
    {
      images: report.homepage.imageCount,
      videos: report.homepage.videoCount,
      missingImages: imageSampleMissing.length,
      lfsOrMissingVideos: videoAvailability.filter((v) => v.missing || v.lfsPointer).length
    },
    null,
    2
  )
);
