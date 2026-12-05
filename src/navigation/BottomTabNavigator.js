import React from 'react';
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
import FloatingTabBar from './FloatingTabBar';

const Tab = createBottomTabNavigator();
const ChatsStack = createNativeStackNavigator();
const HubStack = createNativeStackNavigator();

function tabSceneStyleInterpolator({ current }) {
  return {
    sceneStyle: {
      opacity: current.progress.interpolate({
        inputRange: [-1, 0, 1],
        outputRange: [0, 1, 0],
      }),
      transform: [{
        scale: current.progress.interpolate({
          inputRange: [-1, 0, 1],
          outputRange: [0.985, 1, 0.985],
        }),
      }],
    },
  };
}

function ChatsStackNavigator() {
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
  return (
    <Tab.Navigator
      tabBar={props => <FloatingTabBar {...props} />}
      screenOptions={({ route }) => ({
        headerShown: false,
        animation: 'fade',
        sceneStyleInterpolator: tabSceneStyleInterpolator,
        transitionSpec: {
          animation: 'timing',
          config: { duration: 220 },
        },
        sceneStyle: { backgroundColor: 'transparent' },
      })}
    >
      <Tab.Screen name="Chats" component={ChatsStackNavigator} options={{ tabBarLabel: 'Chats' }} />
      <Tab.Screen name="Feed" component={FeedScreen} options={{ tabBarLabel: 'Feed' }} />
      <Tab.Screen name="Reels" component={ReelsScreen} options={{ tabBarLabel: 'Reels' }} />
      <Tab.Screen name="HubM7" component={HubStackNavigator} options={{ tabBarLabel: 'Hub' }} />
      <Tab.Screen
        name="Downloads"
        component={DownloadScreen}
        options={{ tabBarButton: () => null, tabBarStyle: { display: 'none' } }}
      />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ tabBarLabel: 'Perfil' }} />
    </Tab.Navigator>
  );
}
