import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useM7Theme } from '../theme/M7ThemeProvider';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const tabLabels = {
  Chats: 'Frequência',
  Feed: 'Sinal',
  Reels: 'Pulso',
  HubM7: 'Núcleo',
  Profile: 'Identidade',
};

function FloatingTabBar({ state, descriptors, navigation, insets }) {
  const { theme } = useM7Theme();
  const routes = state.routes.filter(route => route.name !== 'Downloads');

  return (
    <View pointerEvents="box-none" style={[styles.positioner, { bottom: (insets?.bottom || 0) + 18 }]}>
      <View
        pointerEvents="none"
        style={[
          styles.shadowLayer,
          { backgroundColor: `${theme.colors.accentRed}12` },
        ]}
      />
      <View
        style={[
          styles.bar,
          {
            borderColor: 'rgba(255,255,255,0.16)',
            shadowColor: theme.colors.accentRed,
          },
        ]}
      >
        <BlurView
          intensity={96}
          tint="dark"
          blurMethod="dimezisBlurView"
          style={StyleSheet.absoluteFill}
        />
        <View pointerEvents="none" style={styles.barTint} />
        <View style={styles.items}>
          {routes.map(route => {
            const { options } = descriptors[route.key];
            const focused = state.routes[state.index].key === route.key;
            const label = tabLabels[route.name] || options.tabBarLabel || options.title;
            const onPress = () => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!focused && !event.defaultPrevented) {
                navigation.navigate(route.name, route.params);
              }
            };

            return (
              <TabButton
                key={route.key}
                accessibilityLabel={options.tabBarAccessibilityLabel || label}
                focused={focused}
                icon={route.name}
                label={label}
                onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })}
                onPress={onPress}
                theme={theme}
              />
            );
          })}
        </View>
      </View>
    </View>
  );
}

function TabButton({
  accessibilityLabel,
  focused,
  icon,
  label,
  onLongPress,
  onPress,
  theme,
}) {
  const scale = useSharedValue(focused ? 1.1 : 1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  React.useEffect(() => {
    scale.value = withSpring(focused ? 1.1 : 1, { damping: 15, stiffness: 280 });
  }, [focused, scale]);

  function handlePressIn() {
    scale.value = withSpring(0.9, { damping: 16, stiffness: 340 });
  }

  function handlePressOut() {
    scale.value = withSpring(focused ? 1.1 : 1, { damping: 15, stiffness: 280 });
  }

  function handlePress() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(error => {
      console.warn('Tab haptic feedback unavailable:', error);
    });
    onPress();
  }

  return (
    <AnimatedPressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      accessibilityState={{ selected: focused }}
      onLongPress={onLongPress}
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[styles.item, animatedStyle]}
    >
      {focused && (
        <View
          pointerEvents="none"
          style={[
            styles.activeGlow,
            {
              backgroundColor: `${theme.colors.accentRed}20`,
              opacity: 0.9,
              shadowColor: theme.colors.accentRed,
            },
          ]}
        />
      )}
      <View
        style={[
          styles.iconGlow,
          focused && {
            shadowColor: theme.colors.accentRed,
            shadowOpacity: 0.8,
          },
        ]}
      >
        <TabIcon color={focused ? theme.colors.accentRed : `${theme.colors.mutedText}CC`} name={icon} />
      </View>
      <Text
        numberOfLines={1}
        style={[
          styles.label,
          {
            color: focused ? theme.colors.accentRed : theme.colors.mutedText,
            fontFamily: theme.fonts.bodyMedium,
          },
          focused && {
            fontWeight: '700',
            textShadowColor: `${theme.colors.accentRed}A6`,
            textShadowRadius: 9,
          },
        ]}
      >
        {label}
      </Text>
    </AnimatedPressable>
  );
}

function TabIcon({ color, name }) {
  const shapeStyle = { borderColor: color };

  if (name === 'Chats') {
    return (
      <View style={styles.iconBox}>
        <View style={[styles.chatBubble, shapeStyle]}>
          <View style={[styles.chatLine, { backgroundColor: color }]} />
          <View style={[styles.chatTail, shapeStyle]} />
        </View>
      </View>
    );
  }

  if (name === 'Feed') {
    return (
      <View style={styles.iconBox}>
        <View style={[styles.signalRing, shapeStyle]} />
        <View style={[styles.signalDot, { backgroundColor: color }]} />
        <View style={[styles.signalSide, styles.signalLeft, shapeStyle]} />
        <View style={[styles.signalSide, styles.signalRight, shapeStyle]} />
      </View>
    );
  }

  if (name === 'Reels') {
    return (
      <View style={[styles.iconBox, styles.pulseIcon]}>
        <View style={[styles.pulseLine, { backgroundColor: color }]} />
        <View style={[styles.pulsePeak, { backgroundColor: color }]} />
        <View style={[styles.pulseLine, styles.pulseTail, { backgroundColor: color }]} />
      </View>
    );
  }

  if (name === 'HubM7') {
    return (
      <View style={styles.iconBox}>
        <View style={[styles.coreDiamond, shapeStyle]} />
        <View style={[styles.coreDot, { backgroundColor: color }]} />
      </View>
    );
  }

  return (
    <View style={styles.iconBox}>
      <View style={[styles.personHead, shapeStyle]} />
      <View style={[styles.personShoulders, shapeStyle]} />
    </View>
  );
}

const styles = StyleSheet.create({
  positioner: {
    position: 'absolute',
    left: 14,
    right: 14,
  },
  shadowLayer: {
    position: 'absolute',
    left: 8,
    right: 8,
    top: 8,
    bottom: -5,
    borderRadius: 30,
    shadowColor: '#000000',
    shadowOpacity: 0.58,
    shadowRadius: 26,
    shadowOffset: { width: 0, height: 14 },
    elevation: 20,
  },
  bar: {
    height: 82,
    borderWidth: 1,
    borderRadius: 30,
    overflow: 'hidden',
    backgroundColor: 'rgba(16,17,23,0.9)',
    shadowOpacity: 0.48,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 20,
  },
  barTint: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(16,17,23,0.34)',
    borderRadius: 30,
  },
  items: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 7,
  },
  item: {
    flex: 1,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  activeGlow: {
    position: 'absolute',
    top: 0,
    width: 58,
    height: 58,
    borderRadius: 29,
    shadowOpacity: 1,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 0 },
    elevation: 9,
  },
  iconBox: {
    width: 23,
    height: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconGlow: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
    elevation: 5,
  },
  chatBubble: {
    width: 18,
    height: 14,
    borderWidth: 1.6,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatLine: {
    width: 8,
    height: 1.2,
    borderRadius: 1,
  },
  chatTail: {
    position: 'absolute',
    left: 2,
    bottom: -3,
    width: 5,
    height: 5,
    borderLeftWidth: 1.4,
    borderBottomWidth: 1.4,
    backgroundColor: 'rgba(12,12,18,0.9)',
    transform: [{ skewY: '-30deg' }],
  },
  signalRing: {
    width: 13,
    height: 13,
    borderWidth: 1.5,
    borderRadius: 7,
  },
  signalDot: {
    position: 'absolute',
    width: 3,
    height: 3,
    borderRadius: 2,
  },
  signalSide: {
    position: 'absolute',
    top: 6,
    width: 4,
    height: 11,
    borderTopWidth: 1.4,
    borderBottomWidth: 1.4,
  },
  signalLeft: {
    left: 0,
    borderLeftWidth: 1.4,
    borderTopLeftRadius: 6,
    borderBottomLeftRadius: 6,
  },
  signalRight: {
    right: 0,
    borderRightWidth: 1.4,
    borderTopRightRadius: 6,
    borderBottomRightRadius: 6,
  },
  pulseIcon: {
    flexDirection: 'row',
  },
  pulseLine: {
    width: 6,
    height: 1.6,
    borderRadius: 1,
  },
  pulsePeak: {
    width: 1.6,
    height: 14,
    borderRadius: 1,
    transform: [{ rotate: '22deg' }],
  },
  pulseTail: {
    width: 7,
  },
  coreDiamond: {
    width: 15,
    height: 15,
    borderWidth: 1.5,
    borderRadius: 3,
    transform: [{ rotate: '45deg' }],
  },
  coreDot: {
    position: 'absolute',
    width: 3,
    height: 3,
    borderRadius: 2,
  },
  personHead: {
    position: 'absolute',
    top: 1,
    width: 8,
    height: 8,
    borderWidth: 1.5,
    borderRadius: 5,
  },
  personShoulders: {
    position: 'absolute',
    bottom: 1,
    width: 17,
    height: 9,
    borderWidth: 1.5,
    borderBottomWidth: 0,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
  },
  label: {
    maxWidth: '100%',
    fontSize: 9,
    letterSpacing: 0.1,
  },
});

export default FloatingTabBar;
