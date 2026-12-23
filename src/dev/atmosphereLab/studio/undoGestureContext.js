import { createContext, useContext } from 'react';

/** Transaction undo délimitée par le début et la fin d’un geste Studio. */
export const UndoGestureContext = createContext({
  begin: () => {},
  end: () => {}
});

export function useUndoGesture() {
  return useContext(UndoGestureContext);
}
