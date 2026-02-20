import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useAuthStore } from '../../store/authStore';

export function ProfileScreen() {
  const { user, signOut } = useAuthStore();

  const handleSignOut = () => {
    Alert.alert('Cerrar sesión', '¿Estás seguro de que deseas cerrar sesión?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Cerrar sesión', style: 'destructive', onPress: signOut },
    ]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Avatar */}
      <View style={styles.avatarSection}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{(user?.name ?? 'U')[0].toUpperCase()}</Text>
        </View>
        <Text style={styles.userName}>{user?.name}</Text>
        <Text style={styles.userEmail}>{user?.email}</Text>
      </View>

      {/* Info card */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Información personal</Text>
        <InfoRow label="Nombre" value={user?.name ?? ''} />
        <InfoRow label="Correo" value={user?.email ?? ''} />
        <InfoRow label="Teléfono" value={user?.phone ?? ''} />
      </View>

      {/* Vehicles - placeholder */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>Mis vehículos</Text>
          <TouchableOpacity>
            <Text style={styles.addButton}>+ Agregar</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.emptyText}>No tienes vehículos guardados</Text>
      </View>

      {/* Payment methods - placeholder */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>Métodos de pago</Text>
          <TouchableOpacity>
            <Text style={styles.addButton}>+ Agregar</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.emptyText}>No tienes tarjetas guardadas</Text>
      </View>

      {/* Privacy */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Privacidad</Text>
        <TouchableOpacity style={styles.linkRow}>
          <Text style={styles.linkText}>📄 Aviso de Privacidad</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.linkRow}>
          <Text style={styles.linkText}>📋 Términos y Condiciones</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.linkRow}>
          <Text style={styles.linkText}>🗑 Solicitar eliminación de datos</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut}>
        <Text style={styles.signOutText}>Cerrar Sesión</Text>
      </TouchableOpacity>

      <Text style={styles.version}>SCW v1.0.0 · México LFPDPPP</Text>
    </ScrollView>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' }}>
      <Text style={{ color: '#6b7280', fontSize: 14 }}>{label}</Text>
      <Text style={{ color: '#111827', fontSize: 14 }}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  content: { padding: 16, paddingBottom: 40 },
  avatarSection: { alignItems: 'center', paddingVertical: 24 },
  avatar: {
    width: 80, height: 80, borderRadius: 40, backgroundColor: '#1a56db',
    justifyContent: 'center', alignItems: 'center', marginBottom: 12,
  },
  avatarText: { color: '#fff', fontSize: 32, fontWeight: 'bold' },
  userName: { fontSize: 20, fontWeight: 'bold', color: '#111827' },
  userEmail: { fontSize: 14, color: '#6b7280', marginTop: 4 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12, elevation: 2 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  cardTitle: { fontSize: 13, fontWeight: '600', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: 0.5 },
  addButton: { color: '#1a56db', fontWeight: '600', fontSize: 14 },
  emptyText: { color: '#9ca3af', fontSize: 14, textAlign: 'center', paddingVertical: 12 },
  linkRow: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  linkText: { fontSize: 14, color: '#374151' },
  signOutButton: {
    borderWidth: 1, borderColor: '#ef4444', borderRadius: 8,
    padding: 14, alignItems: 'center', marginBottom: 16,
  },
  signOutText: { color: '#ef4444', fontWeight: '600', fontSize: 15 },
  version: { textAlign: 'center', color: '#d1d5db', fontSize: 12 },
});
