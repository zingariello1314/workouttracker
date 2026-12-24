import { describe, expect, it } from 'vitest';
import { isPersonalWallpaperId } from './personalWallpapers.js';
import { resolveWallpaperEntry } from './wallpaperCatalog.js';

describe('R035-ACT personal wallpapers', () => {
  it('reconnaît les ids personnels', () => {
    expect(isPersonalWallpaperId('hp:homepage_bg_1')).toBe(true);
    expect(isPersonalWallpaperId('lock:u1:0')).toBe(true);
    expect(isPersonalWallpaperId('w201')).toBe(false);
  });

  it('ne remplace pas un fond personnel manquant par w201', () => {
    const catalog = {
      items: [{ id: 'w201', type: 'image', src: '/wallpaper-bank/full/w201.png' }]
    };
    expect(resolveWallpaperEntry('hp:missing', catalog)).toBeNull();
    expect(resolveWallpaperEntry('w201', catalog).id).toBe('w201');
  });

  it('résout un alias de fond d’accueil', () => {
    const catalog = {
      items: [
        {
          id: 'hp:homepage_bg_1',
          aliases: ['homepage_bg_1', 'custom-1'],
          type: 'image',
          src: 'data:image/png;base64,aaa'
        }
      ]
    };
    expect(resolveWallpaperEntry('homepage_bg_1', catalog).src).toContain('data:image');
  });
});
