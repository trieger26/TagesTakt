import { useCallback, useEffect, useState } from 'react';

export type FontScaleMode = 'normal' | 'large' | 'xlarge';

const STORAGE_KEY = 'tagestakt_font_scale';

function readStoredFontScale(): FontScaleMode {
  if (typeof window === 'undefined') return 'normal';
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === 'large' || raw === 'xlarge' || raw === 'normal') {
      return raw;
    }
  } catch {
    // ignore storage errors
  }
  return 'normal';
}

function applyFontScale(mode: FontScaleMode) {
  if (typeof document === 'undefined') return;
  if (mode === 'normal') {
    document.documentElement.removeAttribute('data-font-scale');
  } else {
    document.documentElement.setAttribute('data-font-scale', mode);
  }
}

export function useFontScale() {
  const [fontScale, setFontScaleState] = useState<FontScaleMode>(() => {
    const initial = readStoredFontScale();
    applyFontScale(initial);
    return initial;
  });

  useEffect(() => {
    applyFontScale(fontScale);
  }, [fontScale]);

  const setFontScale = useCallback((next: FontScaleMode) => {
    setFontScaleState(next);
    applyFontScale(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  }, []);

  return { fontScale, setFontScale };
}
