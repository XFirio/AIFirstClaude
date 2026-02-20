import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  RefreshControl, ActivityIndicator,
} from 'react-native';
import { collection, query, where, orderBy, limit, onSnapshot, Timestamp } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { useAuthStore } from '../../store/authStore';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { CustomerStackParams } from '../../navigation/CustomerNavigator';

type Nav = NativeStackNavigationProp<CustomerStackParams>;

interface Reservation {
  id: string;
  serviceTypeName: string;
  requestedDate: string;
  timeWindowLabel: string;
  status: string;
  priceMXN: number;
  vehicleSnapshot: { makeName: string; modelName: string };
}

const STATUS_LABELS: Record<string, string> = {
  pending: 'Pendiente',
  confirmed: 'Confirmada',
  assigned: 'Asignada',
  en_camino: 'En camino',
  en_progreso: 'En progreso',
  completado: 'Completada',
  cancelled: 'Cancelada',
  no_show: 'No presentó',
};

const STATUS_COLORS: Record<string, string> = {
  pending: '#f59e0b',
  confirmed: '#3b82f6',
  assigned: '#8b5cf6',
  en_camino: '#06b6d4',
  en_progreso: '#10b981',
  completado: '#059669',
  cancelled: '#ef4444',
  no_show: '#6b7280',
};

export function HomeScreen() {
  const { user } = useAuthStore();
  const navigation = useNavigation<Nav>();
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, 'reservations'),
      where('customerId', '==', user.uid),
      orderBy('createdAt', 'desc'),
      limit(5)
    );
    const unsub = onSnapshot(q, snap => {
      setReservations(snap.docs.map(d => ({ id: d.id, ...d.data() }) as Reservation));
      setLoading(false);
      setRefreshing(false);
    });
    return unsub;
  }, [user]);

  const activeRes = reservations.find(r =>
    ['confirmed', 'assigned', 'en_camino', 'en_progreso'].includes(r.status)
  );

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => setRefreshing(true)} />}
    >
      {/* Welcome */}
      <View style={styles.heroCard}>
        <Text style={styles.heroGreeting}>¡Hola, {user?.name.split(' ')[0]}! 👋</Text>
        <Text style={styles.heroSub}>¿Listo para darle brillo a tu carro?</Text>
        <TouchableOpacity
          style={styles.heroButton}
          onPress={() => navigation.navigate('Booking' as never)}
        >
          <Text style={styles.heroButtonText}>Reservar Lavado</Text>
        </TouchableOpacity>
      </View>

      {/* Active reservation */}
      {activeRes && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Reservación Activa</Text>
          <TouchableOpacity
            style={styles.activeCard}
            onPress={() => navigation.navigate('ReservationDetail', { reservationId: activeRes.id })}
          >
            <View style={styles.activeRow}>
              <View style={[styles.statusDot, { backgroundColor: STATUS_COLORS[activeRes.status] }]} />
              <Text style={styles.activeStatus}>{STATUS_LABELS[activeRes.status]}</Text>
            </View>
            <Text style={styles.activeService}>{activeRes.serviceTypeName}</Text>
            <Text style={styles.activeMeta}>{activeRes.vehicleSnapshot.makeName} {activeRes.vehicleSnapshot.modelName}</Text>
            <Text style={styles.activeMeta}>{activeRes.requestedDate} · {activeRes.timeWindowLabel}</Text>
            <Text style={styles.activePrice}>${activeRes.priceMXN} MXN</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Recent reservations */}
      <View style={styles.section}>
        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Últimas Reservaciones</Text>
          <TouchableOpacity onPress={() => navigation.navigate('History' as never)}>
            <Text style={styles.seeAll}>Ver todas</Text>
          </TouchableOpacity>
        </View>

        {loading ? <ActivityIndicator style={{ marginTop: 20 }} color="#1a56db" /> : null}

        {!loading && reservations.length === 0 && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🚗</Text>
            <Text style={styles.emptyText}>Aún no tienes reservaciones</Text>
            <Text style={styles.emptySubtext}>¡Reserva tu primer lavado!</Text>
          </View>
        )}

        {reservations.slice(0, 3).map(res => (
          <TouchableOpacity
            key={res.id}
            style={styles.resCard}
            onPress={() => navigation.navigate('ReservationDetail', { reservationId: res.id })}
          >
            <View style={styles.resRow}>
              <View style={styles.resInfo}>
                <Text style={styles.resService}>{res.serviceTypeName}</Text>
                <Text style={styles.resMeta}>{res.requestedDate} · {res.timeWindowLabel}</Text>
                <Text style={styles.resMeta}>{res.vehicleSnapshot.makeName} {res.vehicleSnapshot.modelName}</Text>
              </View>
              <View style={styles.resRight}>
                <View style={[styles.statusPill, { backgroundColor: STATUS_COLORS[res.status] + '20', borderColor: STATUS_COLORS[res.status] }]}>
                  <Text style={[styles.statusPillText, { color: STATUS_COLORS[res.status] }]}>{STATUS_LABELS[res.status]}</Text>
                </View>
                <Text style={styles.resPrice}>${res.priceMXN}</Text>
              </View>
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  heroCard: { backgroundColor: '#1a56db', padding: 24, margin: 16, borderRadius: 16 },
  heroGreeting: { color: '#fff', fontSize: 20, fontWeight: 'bold' },
  heroSub: { color: '#bfdbfe', fontSize: 14, marginTop: 4, marginBottom: 16 },
  heroButton: { backgroundColor: '#fff', borderRadius: 8, padding: 14, alignItems: 'center' },
  heroButtonText: { color: '#1a56db', fontWeight: 'bold', fontSize: 16 },
  section: { paddingHorizontal: 16, marginBottom: 16 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#111827', marginBottom: 12 },
  seeAll: { color: '#1a56db', fontSize: 14 },
  activeCard: { backgroundColor: '#fff', borderRadius: 12, padding: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 8, elevation: 3 },
  activeRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  statusDot: { width: 10, height: 10, borderRadius: 5, marginRight: 8 },
  activeStatus: { fontSize: 13, fontWeight: '600', color: '#374151' },
  activeService: { fontSize: 18, fontWeight: 'bold', color: '#111827', marginBottom: 4 },
  activeMeta: { fontSize: 13, color: '#6b7280' },
  activePrice: { fontSize: 18, fontWeight: 'bold', color: '#1a56db', marginTop: 8 },
  resCard: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
  resRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  resInfo: { flex: 1 },
  resService: { fontSize: 15, fontWeight: '600', color: '#111827' },
  resMeta: { fontSize: 12, color: '#6b7280', marginTop: 2 },
  resRight: { alignItems: 'flex-end', gap: 8 },
  statusPill: { borderRadius: 12, paddingHorizontal: 8, paddingVertical: 3, borderWidth: 1 },
  statusPillText: { fontSize: 11, fontWeight: '600' },
  resPrice: { fontSize: 15, fontWeight: 'bold', color: '#374151' },
  emptyState: { alignItems: 'center', paddingVertical: 40 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyText: { fontSize: 16, fontWeight: '600', color: '#374151' },
  emptySubtext: { fontSize: 14, color: '#9ca3af', marginTop: 4 },
});
