import React from 'react';
import {
  StyleSheet,
  View,
} from 'react-native';
import { MencePressable } from './MencePressable';

function MenceBackdrop({ theme }) {
  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { backgroundColor: theme.colors.background }]}
    />
  );
}

function GlassPanel({ children, theme, style }) {
  return (
    <View
      style={[
        styles.glassPanel,
        { borderColor: theme.colors.panelBorder, backgroundColor: theme.colors.surface },
        style,
      ]}
    >
      <GlassBackground theme={theme} />
      {children}
    </View>
  );
}

function GlassBackground({ theme }) {
  return (
    <View
      pointerEvents="none"
      style={[
        styles.glassBackground,
        { backgroundColor: theme.colors.surface, borderColor: theme.colors.panelBorder },
      ]}
    />
  );
}

function SignalSpectrum({ theme, bars = [28, 48, 34, 68, 42, 84, 50, 72, 38, 58] }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.signalSpectrum}
    >
      {bars.map((height, index) => (
        <View
          key={`${height}-${index}`}
          style={[
            styles.signalBar,
            {
              height: Math.max(3, height / 4),
              backgroundColor: theme.colors.accentRed,
              opacity: 0.35,
            },
          ]}
        />
      ))}
    </View>
  );
}

function GradientButton({
  accessibilityLabel,
  children,
  contentStyle,
  disabled = false,
  theme,
  onPress,
  style,
}) {
  return (
    <View style={style}>
      <MencePressable
        accessibilityLabel={accessibilityLabel}
        accessibilityRole="button"
        disabled={disabled}
        onPress={onPress}
        style={styles.gradientButton}
      >
        <View
          style={[
            styles.gradientButtonFill,
            { backgroundColor: disabled ? '#595B60' : theme?.colors.accentRed || '#C8AD78' },
            contentStyle,
          ]}
        >
          {children}
        </View>
      </MencePressable>
    </View>
  );
}

const styles = StyleSheet.create({
  glassPanel: {
    overflow: 'hidden',
    borderWidth: 1,
    borderRadius: 20,
    shadowColor: '#000000',
    shadowOpacity: 0.07,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  glassBackground: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 1,
  },
  signalSpectrum: {
    height: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  signalBar: {
    width: 3,
    minHeight: 3,
    borderRadius: 2,
  },
  gradientButton: {
    width: '100%',
    overflow: 'hidden',
    borderRadius: 14,
  },
  gradientButtonFill: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    paddingHorizontal: 18,
  },
});

export { GlassBackground, GlassPanel, GradientButton, MenceBackdrop, SignalSpectrum };
