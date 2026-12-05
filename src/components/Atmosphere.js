import React from 'react';
import {
  StyleSheet,
  View,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { MencePressable } from './MencePressable';

function MenceBackdrop({ theme }) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LinearGradient
        colors={[
          theme.colors.background,
          `${theme.colors.surface}F0`,
          `${theme.colors.crimson}22`,
          theme.colors.background,
        ]}
        locations={[0, 0.32, 0.68, 1]}
        start={{ x: 0.08, y: 0 }}
        end={{ x: 0.92, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View
        style={[
          styles.ambientGlow,
          styles.topGlow,
          { backgroundColor: `${theme.colors.accentRed}18` },
        ]}
      />
      <View
        style={[
          styles.ambientGlow,
          styles.bottomGlow,
          { backgroundColor: `${theme.colors.crimson}35` },
        ]}
      />
      <LinearGradient
        colors={['transparent', `${theme.colors.background}20`, theme.colors.background]}
        locations={[0, 0.72, 1]}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}

function GlassPanel({ children, theme, intensity = 68, style }) {
  return (
    <View
      style={[
        styles.glassPanel,
        { borderColor: theme.colors.panelBorder },
        style,
      ]}
    >
      <GlassBackground theme={theme} intensity={intensity} />
      {children}
    </View>
  );
}

function GlassBackground({ theme, intensity = 68 }) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <BlurView
        intensity={intensity}
        tint={theme.isLight ? 'light' : 'dark'}
        blurMethod="dimezisBlurView"
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        colors={[
          theme.isLight ? '#FFFFFFC7' : '#FFFFFF10',
          theme.isLight ? '#FFFFFF8C' : '#FFFFFF04',
          `${theme.colors.crimson}12`,
        ]}
        style={StyleSheet.absoluteFill}
      />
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
        <LinearGradient
          colors={disabled
            ? ['#6F6870', '#463E49']
            : [theme?.colors.accentRed || '#FF526A', theme?.colors.crimson || '#85152D']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.gradientButtonFill, contentStyle]}
        >
          {children}
        </LinearGradient>
      </MencePressable>
    </View>
  );
}

const styles = StyleSheet.create({
  ambientGlow: {
    position: 'absolute',
    width: 270,
    height: 270,
    borderRadius: 135,
    opacity: 0.8,
  },
  topGlow: {
    top: -150,
    right: -100,
  },
  bottomGlow: {
    bottom: -180,
    left: -130,
  },
  glassPanel: {
    overflow: 'hidden',
    borderWidth: 1,
    borderRadius: 24,
    backgroundColor: '#FFFFFF09',
    shadowColor: '#000000',
    shadowOpacity: 0.32,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 14 },
    elevation: 8,
  },
  gradientButton: {
    width: '100%',
    overflow: 'hidden',
    borderRadius: 18,
  },
  gradientButtonFill: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    paddingHorizontal: 18,
    borderWidth: 1,
    borderColor: '#FFFFFF40',
  },
});

export { GlassBackground, GlassPanel, GradientButton, MenceBackdrop };
