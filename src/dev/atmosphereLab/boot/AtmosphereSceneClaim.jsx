import { useEffect } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { bindScenePackUser, loadScenePack } from '../sceneStore';

/** Réclame le pack de scènes du compte dès la session, avant le premier verrouillage. */
export default function AtmosphereSceneClaim() {
  const { currentUser } = useAuth();
  useEffect(() => {
    const userId = currentUser?.id || null;
    bindScenePackUser(userId);
    if (!userId) return undefined;
    try {
      loadScenePack({ userId });
    } catch {
      /* ignore */
    }
    return undefined;
  }, [currentUser?.id]);
  return null;
}
