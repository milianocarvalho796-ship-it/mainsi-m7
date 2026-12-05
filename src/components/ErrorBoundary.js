import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  DevSettings,
} from 'react-native';
import { MencePressable as Pressable } from './MencePressable';

const BACKGROUND = '#000000';
const ACCENT = '#C8AD78';
const HIGHLIGHT = '#E2D1A5';

class ErrorBoundary extends React.Component {
  state = {
    error: null,
    errorInfo: null,
    retryKey: 0,
  };

  static getDerivedStateFromError(error) {
    if (error instanceof Error) {
      return { error };
    }

    const message = typeof error === 'string'
      ? error
      : error && typeof error.message === 'string'
        ? error.message
        : 'Unknown render error';

    return { error: new Error(message) };
  }

  componentDidCatch(error, info) {
    console.error('Mence render error:', error, info.componentStack);
    this.setState({ errorInfo: info });
  }

  retry = () => {
    if (__DEV__) {
      try {
        DevSettings.reload('Mence error boundary retry');
      } catch (error) {
        console.error('Development reload failed:', error);
      }
    }
    this.setState(current => ({
      error: null,
      errorInfo: null,
      retryKey: current.retryKey + 1,
    }));
  };

  render() {
    if (this.state.error) {
      return (
        <View style={styles.screen}>
          <View style={styles.mark}>
            <Text style={styles.markText}>MENCE</Text>
          </View>
          <Text accessibilityRole="alert" style={styles.title}>
            Algo não correu como esperado
          </Text>
          <Text style={styles.description}>
            O Mence encontrou um problema ao abrir esta página. Pode tentar
            recarregar a aplicação; os seus dados guardados permanecem no dispositivo.
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={this.retry}
            style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
          >
            <Text style={styles.buttonText}>RECARREGAR APP</Text>
          </Pressable>
          <Text style={styles.errorMessage}>{this.state.error.message}</Text>
          <ScrollView
            style={styles.diagnostics}
            contentContainerStyle={styles.diagnosticsContent}
          >
            <Text selectable style={styles.stackTrace}>
              {typeof this.state.error.stack === 'string'
                ? this.state.error.stack
                : 'Stack trace unavailable.'}
              {this.state.errorInfo?.componentStack
                ? `\n\nReact component stack:${this.state.errorInfo.componentStack}`
                : ''}
            </Text>
          </ScrollView>
          <Text style={styles.hint}>
            Se o problema persistir, feche e abra a aplicação novamente.
          </Text>
        </View>
      );
    }

    return (
      <View key={this.state.retryKey} style={styles.root}>
        {this.props.children}
      </View>
    );
  }
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  screen: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 28,
    backgroundColor: BACKGROUND,
  },
  mark: {
    width: 64,
    height: 64,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: `${ACCENT}88`,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  markText: {
    color: ACCENT,
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: 2,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 10,
  },
  description: {
    color: '#A8A5AE',
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
    maxWidth: 360,
  },
  button: {
    minHeight: 48,
    minWidth: 190,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: ACCENT,
    borderRadius: 12,
    paddingHorizontal: 20,
    marginTop: 24,
  },
  buttonPressed: {
    opacity: 0.75,
  },
  buttonText: {
    color: BACKGROUND,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  errorMessage: {
    color: '#A8A5AE',
    fontSize: 9,
    textAlign: 'center',
    marginTop: 8,
  },
  diagnostics: {
    width: '100%',
    maxHeight: 220,
    marginTop: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#34313C',
    borderRadius: 12,
  },
  diagnosticsContent: {
    padding: 12,
  },
  stackTrace: {
    color: '#D8D6DE',
    fontSize: 10,
    lineHeight: 15,
    fontFamily: 'monospace',
  },
  hint: {
    color: HIGHLIGHT,
    fontSize: 12,
    textAlign: 'center',
    marginTop: 16,
  },
});

export default ErrorBoundary;
