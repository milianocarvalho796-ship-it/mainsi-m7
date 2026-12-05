import React, { forwardRef, useState } from 'react';
import { Pressable } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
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
  const [pressed, setPressed] = useState(false);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  function handlePressIn(event) {
    setPressed(true);
    if (pressScale && !disabled) {
      scale.value = withSpring(0.985, { damping: 18, stiffness: 320 });
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(error => {
        console.warn('Press haptic feedback unavailable:', error);
      });
    }
    onPressIn?.(event);
  }

  function handlePressOut(event) {
    setPressed(false);
    if (pressScale) {
      scale.value = disabled
        ? withSpring(1, { damping: 18, stiffness: 320 })
        : withSequence(
          withSpring(1.02, { damping: 16, stiffness: 280 }),
          withSpring(1, { damping: 18, stiffness: 320 }),
        );
    }
    onPressOut?.(event);
  }

  const resolvedStyle = typeof style === 'function' ? style({ pressed }) : style;

  return (
    <AnimatedPressable
      {...props}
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
