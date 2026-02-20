import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, Linking, Image,
} from 'react-native';
import { doc, onSnapshot } from 'firebase/firestore';
import { db, api } from '../../services/firebase';
import * as ImagePicker from 'expo-image-picker';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { WasherStackParams } from '../../navigation/WasherNavigator';

type Props = {
  navigation: NativeStackNavigationProp<WasherStackParams, 'JobDetail'>;
  route: RouteProp<WasherStackParams, 'JobDetail'>;
};

type ReservationStatus = 'assigned' | 'en_camino' | 'en_progreso' | 'completado';

const NEXT_STATUS: Record<string, ReservationStatus | null> = {
  assigned: 'en_camino',
  en_camino: 'en_progreso',
  en_progreso: 'completado',
  completado: null,
};

const STATUS_LABELS: Record<string, string> = {
  assigned: 'Asignada', en_camino: 'En camino',
  en_progreso: 'En progreso', completado: 'Completada',
};
const NEXT_BUTTON_LABELS: Record<string, string> = {
  assigned: '🚗 Ir hacia el cliente',
  en_camino: '🧹 Iniciar lavado',
  en_progreso: '✅ Marcar como completado',
};

export function JobDetailScreen({ route, navigation }: Props) {
  const { reservationId } = route.params;
  const [reservation, setReservation] = useState<Record<string, unknown> | null>(null);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    return onSnapshot(doc(db, 'reservations', reservationId), snap => {
      if (snap.exists()) setReservation({ id: snap.id, ...snap.data() });
    });
  }, [reservationId]);

  const handleStatusUpdate = async () => {
    const currentStatus = reservation?.['status'] as string;
    const next = NEXT_STATUS[currentStatus];
    if (!next) return;

    const confirmMsg: Record<string, string> = {
      en_camino: '¿Estás listo para ir hacia el cliente?',
      en_progreso: '¿Deseas iniciar el lavado ahora?',
      completado: '¿Confirmas que el servicio ha sido completado?',
    };

    Alert.alert('Actualizar estado', confirmMsg[next] ?? '¿Continuar?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Confirmar', onPress: async () => {
          setUpdating(true);
          try {
            const fn = api.updateReservationStatus();
            await fn({ reservationId, status: next });
          } catch (err: unknown) {
            Alert.alert('Error', err instanceof Error ? err.message : 'Error al actualizar');
          } finally {
            setUpdating(false);
          }
        }
      },
    ]);
  };

  const handleConfirmCash = async () => {
    try {
      const fn = api.confirmCashPayment();
      await fn({ reservationId, confirmedBy: 'washer' });
      Alert.alert('Pago confirmado', 'Has confirmado el pago en efectivo del cliente.');
    } catch (err: unknown) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Error');
    }
  };

  const openNavigation = () => {
    const geo = reservation?.['geoPoint'] as { lat: number; lng: number } | undefined;
    if (!geo) return;
    const addr = reservation?.['addressSnapshot'] as Record<string, string>;
    const label = encodeURIComponent(`${addr?.['street']} ${addr?.['exteriorNumber']}, ${addr?.['neighborhood']}`);
    Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${geo.lat},${geo.lng}&travelmode=driving`);
  };

  const openWhatsApp = () => {
    // Customer phone would be loaded from their profile in a full implementation
    Linking.openURL('https://wa.me/');
  };

  const takePhoto = async (type: 'before' | 'after') => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permiso requerido', 'Necesitamos acceso a tu cámara para tomar fotos del servicio');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ quality: 0.8, allowsEditing: true });
    if (!result.canceled) {
      // In full implementation: upload to Firebase Storage and update reservation
      Alert.alert('Foto tomada', `Foto ${type === 'before' ? 'antes' : 'después'} capturada. (Subida pendiente de implementar)`);
    }
  };

  if (!reservation) return <View style={styles.center}><Text>Cargando...</Text></View>;

  const status = reservation['status'] as string;
  const nextStatus = NEXT_STATUS[status];
  const isCash = reservation['paymentMethod'] === 'cash';
  const vs = reservation['vehicleSnapshot'] as Record<string, string>;
  const addr = reservation['addressSnapshot'] as Record<string, string>;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Status */}
      <View style={styles.statusRow}>
        <Text style={styles.statusLabel}>{STATUS_LABELS[status] ?? status}</Text>
        <Text style={styles.serviceName}>{reservation['serviceTypeName'] as string}</Text>
      </View>

      {/* Vehicle */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Vehículo</Text>
        <Text style={styles.infoMain}>{vs?.['makeName']} {vs?.['modelName']}</Text>
        {vs?.['color'] ? <Text style={styles.infoSub}>Color: {vs['color']}</Text> : null}
        {vs?.['licensePlate'] ? <Text style={styles.infoSub}>Placas: {vs['licensePlate']}</Text> : null}
      </View>

      {/* Address + Navigate */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Dirección</Text>
        <Text style={styles.infoMain}>{addr?.['street']} {addr?.['exteriorNumber']}</Text>
        <Text style={styles.infoSub}>{addr?.['neighborhood']}, {addr?.['municipality']}</Text>
        <TouchableOpacity style={styles.navButton} onPress={openNavigation}>
          <Text style={styles.navButtonText}>🗺 Navegar</Text>
        </TouchableOpacity>
      </View>

      {/* Contact */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Contacto</Text>
        <TouchableOpacity style={styles.waButton} onPress={openWhatsApp}>
          <Text style={styles.waButtonText}>💬 WhatsApp al cliente</Text>
        </TouchableOpacity>
      </View>

      {/* Photos */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Fotos del servicio</Text>
        <View style={styles.photoRow}>
          <TouchableOpacity style={styles.photoButton} onPress={() => takePhoto('before')}>
            <Text style={styles.photoButtonText}>📷 Foto antes</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.photoButton} onPress={() => takePhoto('after')}>
            <Text style={styles.photoButtonText}>📷 Foto después</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Payment */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Pago</Text>
        <Text style={styles.infoMain}>${reservation['priceMXN'] as number} MXN</Text>
        <Text style={styles.infoSub}>{isCash ? '💵 Efectivo' : '💳 Tarjeta (ya cobrado)'}</Text>
        {isCash && status === 'completado' && (
          <TouchableOpacity style={styles.confirmCashButton} onPress={handleConfirmCash}>
            <Text style={styles.confirmCashText}>✓ Confirmar cobro en efectivo</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Primary action button */}
      {nextStatus && (
        <TouchableOpacity
          style={[styles.actionButton, updating && { opacity: 0.6 }]}
          onPress={handleStatusUpdate}
          disabled={updating}
        >
          <Text style={styles.actionButtonText}>
            {updating ? 'Actualizando...' : NEXT_BUTTON_LABELS[status]}
          </Text>
        </TouchableOpacity>
      )}

      {status === 'completado' && (
        <View style={styles.completedBanner}>
          <Text style={styles.completedText}>🎉 ¡Servicio completado!</Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  content: { padding: 16, paddingBottom: 40 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  statusRow: { marginBottom: 16 },
  statusLabel: { fontSize: 13, color: '#059669', fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  serviceName: { fontSize: 22, fontWeight: 'bold', color: '#111827', marginTop: 4 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12, elevation: 2 },
  cardTitle: { fontSize: 12, fontWeight: '600', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10 },
  infoMain: { fontSize: 16, fontWeight: '600', color: '#111827' },
  infoSub: { fontSize: 13, color: '#6b7280', marginTop: 4 },
  navButton: { backgroundColor: '#1a56db', borderRadius: 8, padding: 12, alignItems: 'center', marginTop: 12 },
  navButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
  waButton: { backgroundColor: '#25D366', borderRadius: 8, padding: 12, alignItems: 'center' },
  waButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
  photoRow: { flexDirection: 'row', gap: 10 },
  photoButton: { flex: 1, borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, padding: 12, alignItems: 'center', borderStyle: 'dashed' },
  photoButtonText: { color: '#6b7280', fontSize: 13 },
  confirmCashButton: { backgroundColor: '#059669', borderRadius: 8, padding: 12, alignItems: 'center', marginTop: 12 },
  confirmCashText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
  actionButton: { backgroundColor: '#059669', borderRadius: 12, padding: 18, alignItems: 'center', marginBottom: 12 },
  actionButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  completedBanner: { backgroundColor: '#d1fae5', borderRadius: 12, padding: 16, alignItems: 'center' },
  completedText: { color: '#059669', fontWeight: 'bold', fontSize: 16 },
});
