import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { HomeScreen } from '../screens/customer/HomeScreen';
import { BookingScreen } from '../screens/customer/BookingScreen';
import { HistoryScreen } from '../screens/customer/HistoryScreen';
import { ProfileScreen } from '../screens/customer/ProfileScreen';
import { ReservationDetailScreen } from '../screens/customer/ReservationDetailScreen';

export type CustomerStackParams = {
  Home: undefined;
  Booking: undefined;
  History: undefined;
  Profile: undefined;
  ReservationDetail: { reservationId: string };
};

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator<CustomerStackParams>();

function CustomerTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          const icons: Record<string, keyof typeof Ionicons.glyphMap> = {
            Inicio: focused ? 'home' : 'home-outline',
            Reservar: focused ? 'add-circle' : 'add-circle-outline',
            Historial: focused ? 'time' : 'time-outline',
            Perfil: focused ? 'person' : 'person-outline',
          };
          return <Ionicons name={icons[route.name] ?? 'help'} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#1a56db',
        tabBarInactiveTintColor: '#6b7280',
        headerStyle: { backgroundColor: '#1a56db' },
        headerTintColor: '#fff',
        headerTitleStyle: { fontWeight: 'bold' },
      })}
    >
      <Tab.Screen name="Inicio" component={HomeScreen} />
      <Tab.Screen name="Reservar" component={BookingScreen} />
      <Tab.Screen name="Historial" component={HistoryScreen} />
      <Tab.Screen name="Perfil" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

export function CustomerNavigator() {
  return (
    <Stack.Navigator>
      <Stack.Screen name="Home" component={CustomerTabs} options={{ headerShown: false }} />
      <Stack.Screen
        name="ReservationDetail"
        component={ReservationDetailScreen}
        options={{ title: 'Detalle de Reservación', headerStyle: { backgroundColor: '#1a56db' }, headerTintColor: '#fff' }}
      />
    </Stack.Navigator>
  );
}
