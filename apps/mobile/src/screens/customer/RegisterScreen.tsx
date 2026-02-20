import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView, Alert, Linking,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuthStore, SignUpParams } from '../../store/authStore';
import { AuthStackParams } from '../../navigation/AuthNavigator';

type Props = { navigation: NativeStackNavigationProp<AuthStackParams, 'Register'> };

export function RegisterScreen({ navigation }: Props) {
  const [form, setForm] = useState({
    name: '', email: '', phone: '', password: '', confirmPassword: '',
  });
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const { signUp, loading, error, clearError } = useAuthStore();

  const update = (field: keyof typeof form) => (value: string) =>
    setForm(prev => ({ ...prev, [field]: value }));

  const handleRegister = async () => {
    if (!form.name || !form.email || !form.phone || !form.password) {
      Alert.alert('Campos requeridos', 'Por favor completa todos los campos');
      return;
    }
    if (form.password !== form.confirmPassword) {
      Alert.alert('Error', 'Las contraseñas no coinciden');
      return;
    }
    if (!acceptedPrivacy) {
      Alert.alert('Aviso de Privacidad', 'Debes aceptar el Aviso de Privacidad para continuar');
      return;
    }
    const params: SignUpParams = {
      email: form.email.trim(),
      password: form.password,
      name: form.name.trim(),
      phone: form.phone.trim(),
      acceptedPrivacy,
    };
    try {
      await signUp(params);
    } catch {
      // error handled by store
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Text style={styles.title}>Crear Cuenta</Text>
          <Text style={styles.subtitle}>¡Únete a SCW Car Wash!</Text>
        </View>

        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity onPress={clearError}><Text style={styles.errorDismiss}>✕</Text></TouchableOpacity>
          </View>
        ) : null}

        {[
          { label: 'Nombre completo', field: 'name' as const, placeholder: 'Juan García', keyboard: 'default' as const },
          { label: 'Correo electrónico', field: 'email' as const, placeholder: 'tu@correo.com', keyboard: 'email-address' as const },
          { label: 'Teléfono (10 dígitos)', field: 'phone' as const, placeholder: '5512345678', keyboard: 'phone-pad' as const },
          { label: 'Contraseña', field: 'password' as const, placeholder: '••••••••', keyboard: 'default' as const, secure: true },
          { label: 'Confirmar contraseña', field: 'confirmPassword' as const, placeholder: '••••••••', keyboard: 'default' as const, secure: true },
        ].map(({ label, field, placeholder, keyboard, secure }) => (
          <View key={field}>
            <Text style={styles.label}>{label}</Text>
            <TextInput
              style={styles.input}
              value={form[field]}
              onChangeText={update(field)}
              placeholder={placeholder}
              keyboardType={keyboard}
              autoCapitalize={field === 'email' ? 'none' : 'words'}
              secureTextEntry={secure ?? false}
              autoCorrect={false}
            />
          </View>
        ))}

        {/* Consentimiento LFPDPPP */}
        <TouchableOpacity style={styles.checkRow} onPress={() => setAcceptedPrivacy(!acceptedPrivacy)}>
          <View style={[styles.checkbox, acceptedPrivacy && styles.checkboxChecked]}>
            {acceptedPrivacy && <Text style={styles.checkmark}>✓</Text>}
          </View>
          <Text style={styles.checkLabel}>
            Acepto los{' '}
            <Text style={styles.link} onPress={() => Linking.openURL('https://speedycarwash.mx/terminos')}>
              Términos y Condiciones
            </Text>{' '}
            y el{' '}
            <Text style={styles.link} onPress={() => Linking.openURL('https://speedycarwash.mx/privacidad')}>
              Aviso de Privacidad
            </Text>
            {' '}(LFPDPPP)
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleRegister}
          disabled={loading}
        >
          <Text style={styles.buttonText}>{loading ? 'Creando cuenta...' : 'Crear Cuenta'}</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.navigate('Login')} style={styles.linkRow}>
          <Text style={styles.linkText}>¿Ya tienes cuenta? <Text style={styles.linkBold}>Inicia sesión</Text></Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  scroll: { flexGrow: 1, padding: 24 },
  header: { alignItems: 'center', paddingVertical: 24 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#1a56db' },
  subtitle: { fontSize: 14, color: '#6b7280', marginTop: 4 },
  errorBox: {
    backgroundColor: '#fef2f2', borderRadius: 8, padding: 12,
    flexDirection: 'row', justifyContent: 'space-between',
    marginBottom: 16, borderLeftWidth: 4, borderLeftColor: '#ef4444',
  },
  errorText: { color: '#dc2626', flex: 1, fontSize: 14 },
  errorDismiss: { color: '#dc2626', fontWeight: 'bold' },
  label: { fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 6, marginTop: 16 },
  input: {
    borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8,
    padding: 12, fontSize: 16, backgroundColor: '#f9fafb',
  },
  checkRow: { flexDirection: 'row', alignItems: 'flex-start', marginTop: 24, gap: 10 },
  checkbox: {
    width: 22, height: 22, borderWidth: 2, borderColor: '#d1d5db',
    borderRadius: 4, alignItems: 'center', justifyContent: 'center',
  },
  checkboxChecked: { backgroundColor: '#1a56db', borderColor: '#1a56db' },
  checkmark: { color: '#fff', fontSize: 14, fontWeight: 'bold' },
  checkLabel: { flex: 1, fontSize: 13, color: '#374151', lineHeight: 20 },
  link: { color: '#1a56db', textDecorationLine: 'underline' },
  button: {
    backgroundColor: '#1a56db', borderRadius: 8,
    padding: 16, alignItems: 'center', marginTop: 24,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  linkRow: { alignItems: 'center', marginTop: 16 },
  linkText: { color: '#6b7280', fontSize: 14 },
  linkBold: { color: '#1a56db', fontWeight: 'bold' },
});
