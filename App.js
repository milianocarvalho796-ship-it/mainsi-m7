import { SafeAreaProvider } from 'react-native-safe-area-context';
import React, { useEffect, useMemo, useState } from 'react';
import { DarkTheme, NavigationContainer } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Orbitron_400Regular } from '@expo-google-fonts/orbitron/400Regular';
import { Orbitron_500Medium } from '@expo-google-fonts/orbitron/500Medium';
import { Orbitron_700Bold } from '@expo-google-fonts/orbitron/700Bold';
import { JetBrainsMono_400Regular } from '@expo-google-fonts/jetbrains-mono/400Regular';
import { JetBrainsMono_500Medium } from '@expo-google-fonts/jetbrains-mono/500Medium';
import { JetBrainsMono_700Bold } from '@expo-google-fonts/jetbrains-mono/700Bold';
import { SpaceGrotesk_400Regular } from '@expo-google-fonts/space-grotesk/400Regular';
import { SpaceGrotesk_500Medium } from '@expo-google-fonts/space-grotesk/500Medium';
import { SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk/700Bold';
import { onAuthStateChanged } from 'firebase/auth';
import { ActivityIndicator, Text, View } from 'react-native';
import ErrorBoundary from './src/components/ErrorBoundary';
import { MenceBackdrop } from './src/components/Atmosphere';
import LoginScreen from './src/screens/LoginScreen';
import BottomTabNavigator from './src/navigation/BottomTabNavigator';
import { getFriendlyErrorMessage } from './src/utils/errorMessages';
import { M7ThemeProvider, useM7Theme } from './src/theme/M7ThemeProvider';
import { firebaseConfigError } from './src/services/firebase';

let auth;
let authInitializationError = '';

try {
  const firebaseAuth = require('./src/services/firebaseAuth');
  auth = firebaseAuth.auth;
  authInitializationError = firebaseAuth.authInitializationError;
} catch (error) {
  authInitializationError = getFriendlyErrorMessage(
    error,
    'Não foi possível iniciar a autenticação Firebase.',
  );
}

function AppNavigation() {
  const { theme } = useM7Theme();
  const [authUser, setAuthUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState('');
  const [fontsLoaded, fontError] = useFonts({
    Orbitron_400Regular,
    Orbitron_500Medium,
    Orbitron_700Bold,
    JetBrainsMono_400Regular,
    JetBrainsMono_500Medium,
    JetBrainsMono_700Bold,
    SpaceGrotesk_400Regular,
    SpaceGrotesk_500Medium,
    SpaceGrotesk_700Bold,
  });

  useEffect(() => {
    let unsubscribe;

    if (!auth) {
      setAuthError(authInitializationError || 'Autenticação indisponível. Verifique a configuração e reinicie o app.');
      setAuthReady(true);
      return undefined;
    }

    try {
      unsubscribe = onAuthStateChanged(
        auth,
        user => {
          setAuthUser(user);
          setAuthReady(true);
          setAuthError('');
        },
        error => {
          setAuthError(getFriendlyErrorMessage(
            error,
            'Não foi possível verificar a sessão. Tente novamente.',
          ));
          setAuthReady(true);
        },
      );
    } catch (error) {
      setAuthError(getFriendlyErrorMessage(
        error,
        'Não foi possível verificar a sessão. Tente novamente.',
      ));
      setAuthReady(true);
    }

    return () => {
      try {
        unsubscribe?.();
      } catch (error) {
        console.error('Unable to stop authentication listener:', error);
      }
    };
  }, []);

  const navigationTheme = useMemo(() => ({
    ...DarkTheme,
    colors: {
      ...DarkTheme.colors,
      primary: theme.colors.accentRed,
      background: 'transparent',
      card: 'transparent',
      text: theme.colors.text,
      border: theme.colors.panelBorder,
      notification: theme.colors.highlight,
    },
  }), [theme]);

  if (firebaseConfigError || (!auth && authInitializationError)) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          padding: 28,
          backgroundColor: theme.colors.background,
        }}
      >
        <Text
          accessibilityRole="alert"
          style={{
            color: theme.colors.highlight,
            fontSize: 20,
            fontWeight: '700',
            textAlign: 'center',
            marginBottom: 12,
          }}
        >
          Serviço temporariamente indisponível
        </Text>
        <Text style={{ color: theme.colors.text, textAlign: 'center' }}>
          Não foi possível ligar à aplicação. Verifique a configuração e tente novamente mais tarde.
        </Text>
      </View>
    );
  }

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <MenceBackdrop theme={theme} />
      {!authReady ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator color={theme.colors.accentRed} />
        </View>
      ) : authUser ? (
        <NavigationContainer
          documentTitle={{
            formatter: options => (options?.title ? `${options.title} | Mence.` : 'Mence.'),
          }}
          theme={navigationTheme}
        >
          <BottomTabNavigator />
        </NavigationContainer>
      ) : (
        <>
          {authError ? (
            <Text
              accessibilityRole="alert"
              style={{
                color: theme.colors.highlight,
                backgroundColor: theme.colors.background,
                padding: 8,
                textAlign: 'center',
              }}
            >
              Falha ao verificar a sessão: {authError}
            </Text>
          ) : null}
          <LoginScreen onAuthSuccess={setAuthUser} />
        </>
      )}
      {fontError ? (
        <Text
          accessibilityRole="alert"
          style={{
            color: theme.colors.highlight,
            backgroundColor: theme.colors.background,
            padding: 8,
            textAlign: 'center',
          }}
        >
          Custom fonts unavailable; using platform fallback.
        </Text>
      ) : null}
    </View>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <M7ThemeProvider>
        <SafeAreaProvider><AppNavigation /></SafeAreaProvider>
      </M7ThemeProvider>
    </ErrorBoundary>
  );
}
