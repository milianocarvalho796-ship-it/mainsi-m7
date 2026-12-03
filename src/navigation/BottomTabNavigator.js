import React from 'react';
import { StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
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

function ChatsStackNavigator() {
  const { theme } = useM7Theme();

  return (
    <ChatsStack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: theme.colors.background },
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
        contentStyle: { backgroundColor: theme.colors.background },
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
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.tokens.colors.textPrimary,
        tabBarInactiveTintColor: theme.tokens.colors.textSecondary,
        tabBarStyle: [
          styles.tabBar,
          {
            backgroundColor: theme.tokens.colors.surface,
            borderTopColor: theme.colors.crimson,
          },
        ],
        tabBarLabelStyle: {
          ...styles.tabLabel,
          fontFamily: theme.fonts.bodyMedium,
        },
      }}
    >
      <Tab.Screen name="Chats" component={ChatsStackNavigator} />
      <Tab.Screen name="Feed" component={FeedScreen} />
      <Tab.Screen name="Reels" component={ReelsScreen} />
      <Tab.Screen name="HubM7" component={HubStackNavigator} options={{ tabBarLabel: 'Hub M7' }} />
      <Tab.Screen
        name="Downloads"
        component={DownloadScreen}
        options={{ tabBarButton: () => null }}
      />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  tabLabel: {},
});
