import React, { useRef } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';

function MenceBackdrop({ theme }) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LinearGradient
        colors={[
          theme.colors.background,
          `${theme.colors.crimson}35`,
          theme.colors.background,
        ]}
        locations={[0, 0.48, 1]}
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

function GlassPanel({ children, theme, intensity = 24, style }) {
  return (
    <View
      style={[
        styles.glassPanel,
        { borderColor: theme.colors.panelBorder },
        style,
      ]}
    >
      <BlurView
        intensity={intensity}
        tint={theme.isLight ? 'light' : 'dark'}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        colors={[
          theme.isLight ? '#FFFFFFC7' : '#FFFFFF12',
          theme.isLight ? '#FFFFFF8C' : '#FFFFFF04',
          `${theme.colors.crimson}18`,
        ]}
        style={StyleSheet.absoluteFill}
      />
      {children}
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
  const scale = useRef(new Animated.Value(1)).current;

  function animateTo(value) {
    Animated.spring(scale, {
      toValue: value,
      speed: 28,
      bounciness: 2,
      useNativeDriver: true,
    }).start();
  }

  return (
    <Animated.View style={[style, { transform: [{ scale }] }]}>
      <Pressable
        accessibilityLabel={accessibilityLabel}
        accessibilityRole="button"
        disabled={disabled}
        onPress={onPress}
        onPressIn={() => animateTo(0.98)}
        onPressOut={() => animateTo(1)}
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
      </Pressable>
    </Animated.View>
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
    backgroundColor: '#FFFFFF08',
    shadowColor: '#000000',
    shadowOpacity: 0.2,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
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

export { GlassPanel, GradientButton, MenceBackdrop };
