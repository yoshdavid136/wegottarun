import { Text } from 'react-native';
import { Tabs } from 'expo-router';

// Text/emoji icons for now to avoid pulling in @expo/vector-icons before
// it's actually needed elsewhere — swap for real icons whenever that's added.
function TabIcon({ emoji }) {
  return <Text style={{ fontSize: 20 }}>{emoji}</Text>;
}

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: '#0f172a' }}>
      <Tabs.Screen
        name="social"
        options={{ title: 'Social', tabBarIcon: () => <TabIcon emoji="🏃" /> }}
      />
      <Tabs.Screen
        name="tracking"
        options={{ title: 'Tracking', tabBarIcon: () => <TabIcon emoji="📍" /> }}
      />
      <Tabs.Screen
        name="coaching"
        options={{ title: 'Coaching', tabBarIcon: () => <TabIcon emoji="📅" /> }}
      />
    </Tabs>
  );
}
