import 'react-native-gesture-handler';
import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Constants from 'expo-constants';
import { StripeProvider } from '@stripe/stripe-react-native';
import { AppNavigator } from './src/navigation';

export default function App() {
  const stripeKey = (Constants.expoConfig?.extra?.['stripePublishableKey'] as string) ?? '';

  return (
    <SafeAreaProvider>
      <StripeProvider publishableKey={stripeKey} merchantIdentifier="merchant.mx.speedycarwash">
        <StatusBar style="light" />
        <AppNavigator />
      </StripeProvider>
    </SafeAreaProvider>
  );
}
