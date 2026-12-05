import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useM7Theme } from '../theme/M7ThemeProvider';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function GlassCard({
  accessibilityLabel,
  children,
  contentStyle,
  intensity = 72,
  onPress,
  style,
}) {
  const { theme } = useM7Theme();
  const pressProgress = useSharedValue(0);
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    borderColor: interpolateColor(
      pressProgress.value,
      [0, 1],
      ['rgba(255,255,255,0.12)', `${theme.colors.accentRed}D9`],
    ),
    shadowColor: theme.colors.accentRed,
    shadowOpacity: 0.28 + (pressProgress.value * 0.28),
    shadowRadius: 18 + (pressProgress.value * 8),
  }), [theme.colors.accentRed]);
  const Component = onPress ? AnimatedPressable : Animated.View;
  const pressHandlers = onPress
    ? {
      accessibilityLabel,
      accessibilityRole: 'button',
      onPress,
      onPressIn: () => {
        scale.value = withSpring(0.975, { damping: 16, stiffness: 320 });
        pressProgress.value = withSpring(1, { damping: 18, stiffness: 280 });
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(error => {
          console.warn('Card haptic feedback unavailable:', error);
        });
      },
      onPressOut: () => {
        scale.value = withSpring(1, { damping: 16, stiffness: 300 });
        pressProgress.value = withTiming(0, { duration: 220 });
      },
    }
    : {};

  return (
    <Component
      {...pressHandlers}
      style={[styles.card, style, animatedStyle]}
    >
      <View pointerEvents="none" style={styles.glass}>
        <BlurView
          intensity={Math.max(84, intensity)}
          tint={theme.isLight ? 'light' : 'dark'}
          blurMethod="dimezisBlurView"
          style={StyleSheet.absoluteFill}
        />
        <View style={[styles.tint, { backgroundColor: theme.isLight ? '#FFFFFFA8' : 'rgba(20,22,29,0.68)' }]} />
        <View style={[styles.topEdge, { backgroundColor: `${theme.colors.accentRed}50` }]} />
      </View>
      <View style={[styles.content, contentStyle]}>{children}</View>
    </Component>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: 'rgba(21,23,30,0.76)',
    padding: 18,
    shadowColor: '#000000',
    shadowOpacity: 0.48,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 14 },
    elevation: 11,
  },
  glass: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 21,
    overflow: 'hidden',
  },
  tint: {
    ...StyleSheet.absoluteFillObject,
  },
  content: {
    flex: 1,
  },
  topEdge: {
    position: 'absolute',
    left: 18,
    right: 18,
    top: 0,
    height: 1,
  },
});

export default GlassCard;
