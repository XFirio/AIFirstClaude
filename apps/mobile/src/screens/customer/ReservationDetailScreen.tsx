import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Linking } from 'react-native';
import { doc, onSnapshot } from 'firebase/firestore';
import { db, api } from '../../services/firebase';
import { useAuthStore } from '../../store/authStore';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { CustomerStackParams } from '../../navigation/CustomerNavigator';

type Props = {
  navigation: NativeStackNavigationProp<CustomerStackParams, 'ReservationDetail'>;
  route: RouteProp<CustomerStackParams, 'ReservationDetail'>;
};

const STATUS_LABELS: Record<string, string> = {
  pending: 'Pendiente', confirmed: 'Confirmada', assigned: 'Asignada',
  en_camino: 'En camino', en_progreso: 'En progreso', completado: 'Completada',
  cancelled: 'Cancelada', no_show: 'No presentó',
};
const STATUS_COLORS: Record<string, string> = {
  pending: '#f59e0b', confirmed: '#3b82f6', assigned: '#8b5cf6',
  en_camino: '#06b6d4', en_progreso: '#10b981', completado: '#059669',
  cancelled: '#ef4444', no_show: '#6b7280',
};

export function ReservationDetailScreen({ route, navigation }: Props) {
  const { reservationId } = route.params;
  const { user } = useAuthStore();
  const [reservation, setReservation] = useState<Record<string, unknown> | null>(null);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    return onSnapshot(doc(db, 'reservations', reservationId), snap => {
      if (snap.exists()) setReservation({ id: snap.id, ...snap.data() });
    });
  }, [reservationId]);

  const handleCancel = () => {
    Alert.prompt('Cancelar reservación', 'Por favor indica el motivo de cancelación:', async (reason) => {
      if (!reason || reason.length < 5) return;
      setCancelling(true);
      try {
        const fn = api.cancelReservation();
        await fn({ reservationId, reason });
        Alert.alert('Reservación cancelada', 'Tu reservación ha sido cancelada.');
        navigation.goBack();
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Error al cancelar';
        Alert.alert('Error', msg);
      } finally {
        setCancelling(false);
      }
    });
  };

  const handleConfirmCash = async () => {
    try {
      const fn = api.confirmCashPayment();
      await fn({ reservationId, confirmedBy: 'client' });
      Alert.alert('Pago confirmado', 'Has confirmado el pago en efectivo.');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al confirmar pago';
      Alert.alert('Error', msg);
    }
  };

  const openWhatsApp = (phone: string) => {
    Linking.openURL(`https://wa.me/${phone}`);
  };

  if (!reservation) {
    return <View style={styles.center}><Text>Cargando...</Text></View>;
  }

  const status = reservation['status'] as string;
  const canCancel = !['completado', 'cancelled', 'en_progreso', 'en_camino'].includes(status);
  const isCash = reservation['paymentMethod'] === 'cash';
  const isCompleted = status === 'completado';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Status badge */}
      <View style={[styles.statusBadge, { backgroundColor: STATUS_COLORS[status] + '20' }]}>
        <View style={[styles.statusDot, { backgroundColor: STATUS_COLORS[status] }]} />
        <Text style={[styles.statusText, { color: STATUS_COLORS[status] }]}>{STATUS_LABELS[status]}</Text>
      </View>

      {/* Service info */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Servicio</Text>
        <Text style={styles.serviceName}>{reservation['serviceTypeName'] as string}</Text>
        <InfoRow label="Fecha" value={reservation['requestedDate'] as string} />
        <InfoRow label="Horario" value={reservation['timeWindowLabel'] as string} />
        <InfoRow label="Precio" value={`$${reservation['priceMXN']} MXN`} />
        <InfoRow label="Pago" value={isCash ? 'Efectivo' : 'Tarjeta'} />
      </View>

      {/* Vehicle */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Vehículo</Text>
        {(() => {
          const vs = reservation['vehicleSnapshot'] as Record<string, string>;
          return (
            <>
              <Text style={styles.serviceName}>{vs?.['makeName']} {vs?.['modelName']}</Text>
              {vs?.['color'] ? <InfoRow label="Color" value={vs['color']} /> : null}
              {vs?.['licensePlate'] ? <InfoRow label="Placas" value={vs['licensePlate']} /> : null}
            </>
          );
        })()}
      </View>

      {/* Address */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Dirección del servicio</Text>
        {(() => {
          const addr = reservation['addressSnapshot'] as Record<string, string>;
          return (
            <Text style={styles.address}>
              {addr?.['street']} {addr?.['exteriorNumber']}{addr?.['interiorNumber'] ? ` Int. ${addr['interiorNumber']}` : ''}{'\n'}
              {addr?.['neighborhood']}, {addr?.['municipality']}, {addr?.['state']} {addr?.['postalCode']}
            </Text>
          );
        })()}
      </View>

      {/* Cash payment confirmation */}
      {isCash && status === 'completado' && (
        <TouchableOpacity style={styles.cashButton} onPress={handleConfirmCash}>
          <Text style={styles.cashButtonText}>✓ Confirmar pago en efectivo</Text>
        </TouchableOpacity>
      )}

      {/* WhatsApp button (shows when washer assigned) */}
      {reservation['assignedWasherId'] && ['assigned', 'en_camino', 'en_progreso'].includes(status) && (
        <TouchableOpacity
          style={styles.waButton}
          onPress={() => openWhatsApp('525500000000')} // Replace with actual washer phone
        >
          <Text style={styles.waButtonText}>💬 Contactar por WhatsApp</Text>
        </TouchableOpacity>
      )}

      {/* Cancel button */}
      {canCancel && (
        <TouchableOpacity
          style={[styles.cancelButton, cancelling && { opacity: 0.6 }]}
          onPress={handleCancel}
          disabled={cancelling}
        >
          <Text style={styles.cancelButtonText}>Cancelar reservación</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 }}>
      <Text style={{ color: '#6b7280', fontSize: 14 }}>{label}</Text>
      <Text style={{ color: '#111827', fontSize: 14, fontWeight: '500' }}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  content: { padding: 16, paddingBottom: 40 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  statusBadge: {
    flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start',
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, marginBottom: 16,
  },
  statusDot: { width: 8, height: 8, borderRadius: 4, marginRight: 6 },
  statusText: { fontSize: 14, fontWeight: '600' },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12, elevation: 2 },
  cardTitle: { fontSize: 12, fontWeight: '600', color: '#9ca3af', textTransform: 'uppercase', marginBottom: 8, letterSpacing: 0.5 },
  serviceName: { fontSize: 18, fontWeight: 'bold', color: '#111827', marginBottom: 8 },
  address: { fontSize: 14, color: '#374151', lineHeight: 22 },
  cashButton: { backgroundColor: '#059669', borderRadius: 8, padding: 14, alignItems: 'center', marginBottom: 10 },
  cashButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 15 },
  waButton: { backgroundColor: '#25D366', borderRadius: 8, padding: 14, alignItems: 'center', marginBottom: 10 },
  waButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 15 },
  cancelButton: { borderWidth: 1, borderColor: '#ef4444', borderRadius: 8, padding: 14, alignItems: 'center', marginTop: 8 },
  cancelButtonText: { color: '#ef4444', fontWeight: '600', fontSize: 15 },
});
