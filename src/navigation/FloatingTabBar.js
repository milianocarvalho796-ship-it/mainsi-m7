import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import MenceIcon from '../components/MenceIcon';
import { useM7Theme } from '../theme/M7ThemeProvider';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const tabLabels = {
  Chats: 'Chats',
  Feed: 'Feed',
  Reels: 'Reels',
  HubM7: 'Hub',
  Profile: 'Perfil',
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
          { backgroundColor: '#000000' },
        ]}
      />
      <View
        style={[
          styles.bar,
          {
            borderColor: theme.colors.panelBorder,
            backgroundColor: theme.colors.surface,
          },
        ]}
      >
        <BlurView
          intensity={96}
          tint="dark"
          blurMethod="dimezisBlurView"
          style={StyleSheet.absoluteFill}
        />
        <View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(23,25,30,0.82)' }]}
        />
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
  const scale = useSharedValue(focused ? 1.03 : 1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  React.useEffect(() => {
    scale.value = withSpring(focused ? 1.03 : 1, { damping: 15, stiffness: 280 });
  }, [focused, scale]);

  function handlePressIn() {
    scale.value = withSpring(0.96, { damping: 16, stiffness: 340 });
  }

  function handlePressOut() {
    scale.value = withSpring(focused ? 1.03 : 1, { damping: 15, stiffness: 280 });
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
      <View style={[styles.iconWrap, focused && { backgroundColor: `${theme.colors.accentRed}12` }]}>
        <MenceIcon
          color={focused ? theme.colors.accentRed : theme.colors.mutedText}
          name={icon === 'HubM7' ? 'hub' : icon === 'Profile' ? 'profile' : icon.toLowerCase()}
          size={21}
        />
      </View>
      <Text
        numberOfLines={1}
        style={[
          styles.label,
          {
            color: focused ? theme.colors.accentRed : theme.colors.mutedText,
            fontFamily: theme.fonts.bodyMedium,
          },
          focused && { fontWeight: '700' },
        ]}
      >
        {label}
      </Text>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  positioner: {
    position: 'absolute',
    left: 16,
    right: 16,
  },
  shadowLayer: {
    position: 'absolute',
    left: 8,
    right: 8,
    top: 8,
    bottom: -5,
    borderRadius: 24,
    shadowColor: '#000000',
    shadowOpacity: 0.5,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 12,
  },
  bar: {
    height: 72,
    borderWidth: 1,
    borderRadius: 22,
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOpacity: 0.25,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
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
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    maxWidth: '100%',
    fontSize: 10,
    letterSpacing: 0,
  },
});

export default FloatingTabBar;
