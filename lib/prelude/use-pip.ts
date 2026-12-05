'use client';

// Orbe flottante : une petite fenêtre toujours au-dessus des autres (API Document
// Picture-in-Picture, Chrome / Edge 116+ sur ordinateur). On y rend l'orbe et ses
// commandes par un portail React : même page, même état, même moteur audio.
// Ailleurs (Firefox, Safari, téléphones) l'API n'existe pas : le bouton ne s'affiche pas.
import { createContext, useCallback, useContext, useEffect, useState } from 'react';

interface DocumentPictureInPicture {
  requestWindow(options?: { width?: number; height?: number }): Promise<Window>;
  readonly window: Window | null;
}
declare global {
  interface Window { documentPictureInPicture?: DocumentPictureInPicture }
}

/** Taille de départ ; la fenêtre se redimensionne ensuite à la main. */
const SIZE = { width: 300, height: 360 };

/** Recopie les feuilles de style de la page : la fenêtre flottante part d'un document vide. */
function copyStyles(to: Document) {
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      const style = to.createElement('style');
      style.textContent = Array.from(sheet.cssRules, (r) => r.cssText).join('\n');
      to.head.appendChild(style);
    } catch {
      // feuille illisible (autre origine) : on la relie par son adresse
      if (!sheet.href) continue;
      const link = to.createElement('link');
      link.rel = 'stylesheet';
      link.href = sheet.href;
      to.head.appendChild(link);
    }
  }
}

export function usePipWindow() {
  const [supported, setSupported] = useState(false);
  const [win, setWin] = useState<Window | null>(null);

  // détecté au montage seulement : le rendu serveur n'a pas de `window`
  useEffect(() => { setSupported('documentPictureInPicture' in window); }, []);

  const open = useCallback(async () => {
    const api = window.documentPictureInPicture;
    if (!api) return;
    if (api.window) { api.window.focus(); return; }
    let w: Window;
    try {
      // doit partir du clic lui-même (geste de l'utilisateur), avant tout `await`
      w = await api.requestWindow(SIZE);
    } catch {
      return; // refusé par le navigateur : rien ne change
    }
    const d = w.document;
    d.title = 'L’Orbe';
    d.documentElement.lang = 'fr';
    d.documentElement.style.background = '#000';
    copyStyles(d);
    d.body.className = 'pr pr-mini-body';
    w.addEventListener('pagehide', () => setWin(null), { once: true });
    setWin(w);
  }, []);

  const close = useCallback(() => { window.documentPictureInPicture?.window?.close(); }, []);

  // la page s'en va : la fenêtre flottante la suit
  useEffect(() => () => { window.documentPictureInPicture?.window?.close(); }, []);

  return { supported, win, open, close };
}

export type Pip = ReturnType<typeof usePipWindow>;

export const PipContext = createContext<Pip | null>(null);

/** null hors de la page de l'orbe (le bouton ne s'affiche alors pas). */
export const usePip = () => useContext(PipContext);
