import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ActivityIndicator, View, StyleSheet } from 'react-native';
import { useAuthStore } from '../store/authStore';
import { CustomerNavigator } from './CustomerNavigator';
import { WasherNavigator } from './WasherNavigator';
import { AuthNavigator } from './AuthNavigator';

const Stack = createNativeStackNavigator();

export function AppNavigator() {
  const { user, initialized, _init } = useAuthStore();

  useEffect(() => {
    const unsub = _init();
    return unsub;
  }, [_init]);

  if (!initialized) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="#1a56db" />
      </View>
    );
  }

  const isWasher = user?.role === 'washer';
  const isCustomer = user?.role === 'customer';

  return (
    <NavigationContainer>
      {!user ? (
        <AuthNavigator />
      ) : isWasher ? (
        <WasherNavigator />
      ) : isCustomer ? (
        <CustomerNavigator />
      ) : (
        // Admin roles handled via web panel
        <AuthNavigator />
      )}
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' },
});
