import React, {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { loadThemePreferences, saveThemePreferences } from '../services/storage/themeStorage';
import {
  createM7Theme,
  defaultThemePreferences,
  normalizeThemePreferences,
} from './m7Theme';
import { getFriendlyErrorMessage } from '../utils/errorMessages';

const M7ThemeContext = createContext(null);

function describeStorageError(error, action) {
  const actionLabel = action === 'loaded' ? 'carregadas' : 'guardadas';
  return getFriendlyErrorMessage(
    error,
    `As definições de personalização não puderam ser ${actionLabel}.`,
  );
}

function M7ThemeProvider({ children }) {
  const [preferences, setPreferences] = useState(defaultThemePreferences);
  const [isReady, setIsReady] = useState(false);
  const [storageError, setStorageError] = useState('');
  const [saveStatus, setSaveStatus] = useState('idle');
  const preferenceRef = useRef(defaultThemePreferences);
  const saveSequence = useRef(0);

  useEffect(() => {
    let active = true;

    async function restorePreferences() {
      try {
        const storedPreferences = await loadThemePreferences();
        if (active) {
          preferenceRef.current = storedPreferences;
          setPreferences(storedPreferences);
        }
      } catch (error) {
        if (active) {
          setStorageError(describeStorageError(error, 'loaded'));
        }
      } finally {
        if (active) {
          setIsReady(true);
        }
      }
    }

    restorePreferences();
    return () => {
      active = false;
    };
  }, []);

  const updatePreferences = useCallback(async changes => {
    if (!isReady) {
      setStorageError('As definições ainda estão a carregar. Tente novamente dentro de instantes.');
      return false;
    }

    let sequence;
    try {
      if (!changes || typeof changes !== 'object' || Array.isArray(changes)) {
        throw new TypeError('As alterações de personalização devem ser um objeto.');
      }
      const preferenceChanges = { ...preferenceRef.current, ...changes };
      if (Object.prototype.hasOwnProperty.call(changes, 'bubbleColor')) {
        preferenceChanges.customBubbleColor = null;
      }
      if (changes.neonIntensity === 'elegant') {
        preferenceChanges.wallpaper = 'oled';
        preferenceChanges.screenWallpapers = { ...defaultThemePreferences.screenWallpapers };
      } else if (
        changes.wallpaper &&
        changes.wallpaper !== 'oled' &&
        preferenceRef.current.neonIntensity === 'elegant'
      ) {
        preferenceChanges.neonIntensity = 'balanced';
      } else if (
        changes.screenWallpapers &&
        preferenceRef.current.neonIntensity === 'elegant' &&
        Object.values(changes.screenWallpapers).some(wallpaper => wallpaper !== 'global')
      ) {
        preferenceChanges.neonIntensity = 'balanced';
      }

      const updatedPreferences = normalizeThemePreferences(preferenceChanges);
      preferenceRef.current = updatedPreferences;
      setPreferences(updatedPreferences);

      sequence = ++saveSequence.current;
      setSaveStatus('saving');
      setStorageError('');
      await saveThemePreferences(updatedPreferences);
      if (sequence === saveSequence.current) setSaveStatus('saved');
      return true;
    } catch (error) {
      if (sequence === undefined || sequence === saveSequence.current) {
        setSaveStatus('error');
        setStorageError(sequence === undefined
          ? getFriendlyErrorMessage(error, 'Estas opções de personalização não são válidas.')
          : describeStorageError(error, 'saved'));
      }
      return false;
    }
  }, [isReady]);
  const updatePreference = useCallback(
    (key, value) => updatePreferences({ [key]: value }),
    [updatePreferences],
  );

  const theme = useMemo(() => createM7Theme(preferences), [preferences]);
  const contextValue = useMemo(() => ({
    theme,
    preferences,
    updatePreference,
    updatePreferences,
    isReady,
    saveStatus,
    storageError,
  }), [theme, preferences, updatePreference, updatePreferences, isReady, saveStatus, storageError]);

  return (
    <M7ThemeContext.Provider value={contextValue}>
      {children}
    </M7ThemeContext.Provider>
  );
}

function useM7Theme(screenScope) {
  const context = React.useContext(M7ThemeContext);
  if (!context) {
    throw new Error('useM7Theme must be used within M7ThemeProvider');
  }

  const scopedTheme = useMemo(
    () => (screenScope ? createM7Theme(context.preferences, screenScope) : context.theme),
    [context.preferences, context.theme, screenScope],
  );
  return useMemo(() => ({ ...context, theme: scopedTheme }), [context, scopedTheme]);
}

export { M7ThemeProvider, useM7Theme };
