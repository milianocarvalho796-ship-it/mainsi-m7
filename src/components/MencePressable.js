import React, { forwardRef, useState } from 'react';
import { Pressable } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const MencePressable = forwardRef(function MencePressable({
  disabled = false,
  onPressIn,
  onPressOut,
  pressScale = true,
  style,
  ...props
}, ref) {
  const scale = useSharedValue(1);
  const holdProgress = useSharedValue(0);
  const [pressed, setPressed] = useState(false);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: scale.value },
      { translateY: interpolate(holdProgress.value, [0, 1], [0, -2]) },
      { rotateZ: `${interpolate(holdProgress.value, [0, 1], [0, -0.5])}deg` },
    ],
    shadowColor: '#000000',
    shadowOpacity: interpolate(holdProgress.value, [0, 1], [0, 0.2]),
    shadowRadius: interpolate(holdProgress.value, [0, 1], [0, 12]),
    elevation: interpolate(holdProgress.value, [0, 1], [0, 5]),
  }));

  function handlePressIn(event) {
    setPressed(true);
    if (pressScale && !disabled) {
      scale.value = withSpring(0.96, { damping: 18, stiffness: 320 });
      holdProgress.value = withDelay(
        420,
        withTiming(1, { duration: 180, easing: Easing.out(Easing.quad) }),
      );
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(error => {
        console.warn('Press haptic feedback unavailable:', error);
      });
    }
    onPressIn?.(event);
  }

  function handlePressOut(event) {
    setPressed(false);
    if (pressScale) {
      scale.value = withSpring(1, { damping: 18, stiffness: 320 });
      holdProgress.value = withTiming(0, { duration: 140 });
    }
    onPressOut?.(event);
  }

  function handleLongPress(event) {
    if (pressScale && !disabled) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(error => {
        console.warn('Long-press haptic feedback unavailable:', error);
      });
    }
    props.onLongPress?.(event);
  }

  const resolvedStyle = typeof style === 'function' ? style({ pressed }) : style;

  return (
    <AnimatedPressable
      {...props}
      onLongPress={handleLongPress}
      ref={ref}
      disabled={disabled}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[resolvedStyle, animatedStyle]}
    />
  );
});

export { MencePressable };
export { MencePressable as NeonPressable };
export default MencePressable;
