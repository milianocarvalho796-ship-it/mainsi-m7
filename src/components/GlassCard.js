import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { BlurView } from 'expo-blur';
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
      ['rgba(255,255,255,0.10)', `${theme.colors.highlight}B8`],
    ),
  }), [theme.colors.highlight]);
  const Component = onPress ? AnimatedPressable : Animated.View;
  const pressHandlers = onPress
    ? {
      accessibilityLabel,
      accessibilityRole: 'button',
      onPress,
      onPressIn: () => {
        scale.value = withSpring(0.97, { damping: 18, stiffness: 280 });
        pressProgress.value = withTiming(1, { duration: 140 });
      },
      onPressOut: () => {
        scale.value = withSpring(1, { damping: 18, stiffness: 280 });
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
          intensity={intensity}
          tint="dark"
          blurMethod="dimezisBlurView"
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.tint} />
        <View style={[styles.topEdge, { backgroundColor: `${theme.colors.highlight}45` }]} />
      </View>
      <View style={[styles.content, contentStyle]}>{children}</View>
    </Component>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    backgroundColor: 'rgba(20,20,28,0.55)',
    padding: 18,
    shadowColor: '#000000',
    shadowOpacity: 0.42,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 12 },
    elevation: 9,
  },
  glass: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 21,
    overflow: 'hidden',
  },
  tint: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(20,20,28,0.55)',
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
