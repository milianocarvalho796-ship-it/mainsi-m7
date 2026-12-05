import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { MencePressable } from '../components/MencePressable';
import ChatScreen from '../screens/ChatScreen';
import ChatsScreen from '../screens/ChatsScreen';
import CustomizationScreen from '../screens/CustomizationScreen';
import DownloadScreen from '../screens/DownloadScreen';
import FeedScreen from '../screens/FeedScreen';
import HubScreen from '../screens/HubScreen';
import ProfileScreen from '../screens/ProfileScreen';
import ReelsScreen from '../screens/ReelsScreen';
import { useM7Theme } from '../theme/M7ThemeProvider';

const Tab = createBottomTabNavigator();
const ChatsStack = createNativeStackNavigator();
const HubStack = createNativeStackNavigator();
const tabGlyphs = {
  Chats: '◉',
  Feed: '⌁',
  Reels: '▷',
  HubM7: '⬡',
  Profile: '◌',
};

function ChatsStackNavigator() {
  const { theme } = useM7Theme();

  return (
    <ChatsStack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: 'transparent' },
        animation: 'fade_from_bottom',
      }}
    >
      <ChatsStack.Screen name="ChatsList" component={ChatsScreen} />
      <ChatsStack.Screen name="ChatDetail" component={ChatScreen} />
    </ChatsStack.Navigator>
  );
}

function HubStackNavigator() {
  const { theme } = useM7Theme();

  return (
    <HubStack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: 'transparent' },
        animation: 'fade_from_bottom',
      }}
    >
      <HubStack.Screen name="HubHome" component={HubScreen} />
      <HubStack.Screen name="Customization" component={CustomizationScreen} />
    </HubStack.Navigator>
  );
}

export default function BottomTabNavigator() {
  const { theme } = useM7Theme();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        animation: 'fade',
        sceneStyle: { backgroundColor: 'transparent' },
        tabBarActiveTintColor: theme.colors.accentRed,
        tabBarInactiveTintColor: theme.tokens.colors.textSecondary,
        tabBarStyle: [
          styles.tabBar,
          {
            backgroundColor: 'transparent',
            borderTopColor: theme.colors.panelBorder,
            borderColor: theme.colors.panelBorder,
            shadowColor: theme.colors.highlight,
          },
        ],
        tabBarBackground: () => (
          <View style={StyleSheet.absoluteFill}>
            <BlurView
              intensity={84}
              tint={theme.isLight ? 'light' : 'dark'}
              blurMethod="dimezisBlurView"
              style={StyleSheet.absoluteFill}
            />
            <View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFill,
                { backgroundColor: `${theme.colors.background}A8` },
              ]}
            />
          </View>
        ),
        tabBarButton: props => <MencePressable {...props} />,
        tabBarIcon: ({ focused, color }) => (
          <Text style={[styles.tabIcon, { color, opacity: focused ? 1 : 0.72 }]}>
            {tabGlyphs[route.name] || '○'}
          </Text>
        ),
        tabBarLabelStyle: {
          ...styles.tabLabel,
          fontFamily: theme.fonts.bodyMedium,
        },
      })}
    >
      <Tab.Screen name="Chats" component={ChatsStackNavigator} options={{ tabBarLabel: 'Frequência' }} />
      <Tab.Screen name="Feed" component={FeedScreen} options={{ tabBarLabel: 'Sinal' }} />
      <Tab.Screen name="Reels" component={ReelsScreen} options={{ tabBarLabel: 'Pulso' }} />
      <Tab.Screen name="HubM7" component={HubStackNavigator} options={{ tabBarLabel: 'Núcleo' }} />
      <Tab.Screen
        name="Downloads"
        component={DownloadScreen}
        options={{ tabBarButton: () => null }}
      />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ tabBarLabel: 'Identidade' }} />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 10,
    height: 76,
    borderTopWidth: 1,
    borderWidth: 1,
    borderRadius: 26,
    overflow: 'hidden',
    elevation: 14,
    shadowColor: '#000000',
    shadowOpacity: 0.24,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 9 },
  },
  tabLabel: {
    fontSize: 9,
    letterSpacing: 0.15,
  },
  tabIcon: {
    fontSize: 19,
    lineHeight: 22,
    fontWeight: '400',
  },
});
