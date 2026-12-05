import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, {
  Easing,
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useM7Theme } from '../theme/M7ThemeProvider';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function GlassCard({
  accessibilityLabel,
  children,
  contentStyle,
  onLongPress,
  onPress,
  style,
}) {
  const { theme } = useM7Theme();
  const pressProgress = useSharedValue(0);
  const holdProgress = useSharedValue(0);
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: scale.value },
      { translateY: interpolate(holdProgress.value, [0, 1], [0, -3]) },
      { rotateZ: `${interpolate(holdProgress.value, [0, 1], [0, -0.5])}deg` },
    ],
    borderColor: interpolateColor(
      pressProgress.value,
      [0, 1],
      [theme.colors.panelBorder, theme.colors.accentRed],
    ),
    shadowOpacity: interpolate(holdProgress.value, [0, 1], [0.06, 0.24]),
    shadowRadius: interpolate(holdProgress.value, [0, 1], [12, 22]),
    elevation: interpolate(holdProgress.value, [0, 1], [2, 7]),
  }), [theme.colors.accentRed, theme.colors.panelBorder]);
  const Component = onPress ? AnimatedPressable : Animated.View;
  const pressHandlers = onPress
    ? {
      accessibilityLabel,
      accessibilityRole: 'button',
      onPress,
      onPressIn: () => {
        scale.value = withSpring(0.96, { damping: 18, stiffness: 340 });
        pressProgress.value = withSpring(1, { damping: 18, stiffness: 280 });
        holdProgress.value = withDelay(
          420,
          withTiming(1, { duration: 180, easing: Easing.out(Easing.quad) }),
        );
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(error => {
          console.warn('Card haptic feedback unavailable:', error);
        });
      },
      onLongPress: event => {
        scale.value = withSpring(0.985, { damping: 18, stiffness: 320 });
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(error => {
          console.warn('Card long-press haptic feedback unavailable:', error);
        });
        onLongPress?.(event);
      },
      onPressOut: () => {
        scale.value = withSpring(1, { damping: 18, stiffness: 320 });
        pressProgress.value = withSpring(0, { damping: 18, stiffness: 280 });
        holdProgress.value = withTiming(0, { duration: 140 });
      },
    }
    : {};

  return (
    <Component
      {...pressHandlers}
      style={[
        styles.card,
        { backgroundColor: theme.colors.surface, borderColor: theme.colors.panelBorder },
        style,
        animatedStyle,
      ]}
    >
      <View style={[styles.content, contentStyle]}>{children}</View>
    </Component>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 18,
    shadowColor: '#000000',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  content: {
    flex: 1,
  },
});

export default GlassCard;
