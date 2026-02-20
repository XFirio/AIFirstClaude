import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { AgendaScreen } from '../screens/washer/AgendaScreen';
import { JobDetailScreen } from '../screens/washer/JobDetailScreen';
import { RouteScreen } from '../screens/washer/RouteScreen';

export type WasherStackParams = {
  Agenda: undefined;
  JobDetail: { reservationId: string };
  Route: undefined;
};

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator<WasherStackParams>();

function WasherTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          const icons: Record<string, keyof typeof Ionicons.glyphMap> = {
            'Mi Agenda': focused ? 'calendar' : 'calendar-outline',
            'Mi Ruta': focused ? 'map' : 'map-outline',
          };
          return <Ionicons name={icons[route.name] ?? 'help'} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#059669',
        tabBarInactiveTintColor: '#6b7280',
        headerStyle: { backgroundColor: '#059669' },
        headerTintColor: '#fff',
        headerTitleStyle: { fontWeight: 'bold' },
      })}
    >
      <Tab.Screen name="Mi Agenda" component={AgendaScreen} />
      <Tab.Screen name="Mi Ruta" component={RouteScreen} />
    </Tab.Navigator>
  );
}

export function WasherNavigator() {
  return (
    <Stack.Navigator>
      <Stack.Screen name="Agenda" component={WasherTabs} options={{ headerShown: false }} />
      <Stack.Screen
        name="JobDetail"
        component={JobDetailScreen}
        options={{ title: 'Detalle del Servicio', headerStyle: { backgroundColor: '#059669' }, headerTintColor: '#fff' }}
      />
    </Stack.Navigator>
  );
}
