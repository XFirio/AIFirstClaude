import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { useAuthStore } from '../../store/authStore';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { CustomerStackParams } from '../../navigation/CustomerNavigator';

type Nav = NativeStackNavigationProp<CustomerStackParams>;

interface Reservation {
  id: string; serviceTypeName: string; requestedDate: string;
  timeWindowLabel: string; status: string; priceMXN: number;
  vehicleSnapshot: { makeName: string; modelName: string };
}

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

export function HistoryScreen() {
  const { user } = useAuthStore();
  const navigation = useNavigation<Nav>();
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, 'reservations'),
      where('customerId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );
    return onSnapshot(q, snap => {
      setReservations(snap.docs.map(d => ({ id: d.id, ...d.data() }) as Reservation));
      setLoading(false);
    });
  }, [user]);

  if (loading) return <ActivityIndicator style={{ flex: 1 }} color="#1a56db" />;

  return (
    <FlatList
      style={styles.container}
      data={reservations}
      keyExtractor={i => i.id}
      contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
      ListEmptyComponent={
        <View style={styles.empty}>
          <Text style={{ fontSize: 48 }}>📋</Text>
          <Text style={styles.emptyText}>Sin reservaciones aún</Text>
        </View>
      }
      renderItem={({ item }) => (
        <TouchableOpacity
          style={styles.card}
          onPress={() => navigation.navigate('ReservationDetail', { reservationId: item.id })}
        >
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.service}>{item.serviceTypeName}</Text>
              <Text style={styles.meta}>{item.vehicleSnapshot.makeName} {item.vehicleSnapshot.modelName}</Text>
              <Text style={styles.meta}>{item.requestedDate} · {item.timeWindowLabel}</Text>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 6 }}>
              <View style={[styles.pill, { backgroundColor: STATUS_COLORS[item.status] + '20' }]}>
                <Text style={[styles.pillText, { color: STATUS_COLORS[item.status] }]}>{STATUS_LABELS[item.status]}</Text>
              </View>
              <Text style={styles.price}>${item.priceMXN}</Text>
            </View>
          </View>
        </TouchableOpacity>
      )}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 10, elevation: 2 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  service: { fontSize: 15, fontWeight: '600', color: '#111827' },
  meta: { fontSize: 12, color: '#6b7280', marginTop: 2 },
  pill: { borderRadius: 12, paddingHorizontal: 8, paddingVertical: 3 },
  pillText: { fontSize: 11, fontWeight: '600' },
  price: { fontSize: 15, fontWeight: 'bold', color: '#374151' },
  empty: { alignItems: 'center', paddingTop: 80 },
  emptyText: { fontSize: 16, color: '#9ca3af', marginTop: 12 },
});
