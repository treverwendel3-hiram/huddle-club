import { Tabs } from 'expo-router/js-tabs';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { Text } from 'react-native';

import { Brand } from '@/constants/theme';
import { AppStateProvider } from '@/state/app-state';

SplashScreen.preventAutoHideAsync();

const icon = (emoji: string) => {
  const TabIcon = () => <Text style={{ fontSize: 20 }}>{emoji}</Text>;
  return TabIcon;
};

export default function RootLayout() {
  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  return (
    <AppStateProvider>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarStyle: { backgroundColor: Brand.forest, borderTopWidth: 0, height: 64 },
          tabBarActiveTintColor: Brand.ink,
          tabBarInactiveTintColor: Brand.offWhite,
          tabBarActiveBackgroundColor: Brand.lavender,
          tabBarItemStyle: { borderRadius: 14, margin: 6 },
          tabBarLabelStyle: { fontWeight: '700', fontSize: 11 },
        }}>
        <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: icon('🏠') }} />
        <Tabs.Screen name="leagues" options={{ title: 'Leagues', tabBarIcon: icon('🏆') }} />
        <Tabs.Screen name="lineup" options={{ title: 'Lineup', tabBarIcon: icon('🏈') }} />
        <Tabs.Screen name="huddle" options={{ title: 'Huddle', tabBarIcon: icon('💬') }} />
        <Tabs.Screen name="import-roster" options={{ title: 'Import', tabBarItemStyle: { display: 'none' } }} />
        <Tabs.Screen name="admin" options={{ title: 'Admin', tabBarItemStyle: { display: 'none' } }} />
        <Tabs.Screen name="settings" options={{ title: 'Settings', tabBarItemStyle: { display: 'none' } }} />
        <Tabs.Screen name="legal" options={{ title: 'Legal', tabBarItemStyle: { display: 'none' } }} />
        <Tabs.Screen name="reset-password" options={{ title: 'Reset password', tabBarItemStyle: { display: 'none' } }} />
      </Tabs>
    </AppStateProvider>
  );
}
