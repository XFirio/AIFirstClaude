import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { useAuthStore } from '../../store/authStore';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { WasherStackParams } from '../../navigation/WasherNavigator';

type Nav = NativeStackNavigationProp<WasherStackParams>;

interface Job {
  id: string; serviceTypeName: string; timeWindowLabel: string;
  priceMXN: number; status: string; paymentMethod: string;
  vehicleSnapshot: { makeName: string; modelName: string };
  addressSnapshot: { street: string; exteriorNumber: string; neighborhood: string; municipality: string };
  scheduledStart?: { toDate: () => Date };
}

const STATUS_LABELS: Record<string, string> = {
  assigned: 'Asignada', en_camino: 'En camino',
  en_progreso: 'En progreso', completado: 'Completada',
};
const STATUS_COLORS: Record<string, string> = {
  assigned: '#8b5cf6', en_camino: '#06b6d4', en_progreso: '#10b981', completado: '#059669',
};

export function AgendaScreen() {
  const { user } = useAuthStore();
  const navigation = useNavigation<Nav>();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [today] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, 'reservations'),
      where('assignedWasherId', '==', user.uid),
      where('requestedDate', '==', today),
      where('status', 'in', ['assigned', 'en_camino', 'en_progreso', 'completado']),
      orderBy('scheduledStart', 'asc')
    );
    return onSnapshot(q, snap => {
      setJobs(snap.docs.map(d => ({ id: d.id, ...d.data() }) as Job));
      setLoading(false);
    });
  }, [user, today]);

  if (loading) return <ActivityIndicator style={{ flex: 1 }} color="#059669" />;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Agenda de hoy</Text>
        <Text style={styles.headerDate}>{today}</Text>
        <Text style={styles.headerCount}>{jobs.length} servicio{jobs.length !== 1 ? 's' : ''}</Text>
      </View>

      <FlatList
        data={jobs}
        keyExtractor={j => j.id}
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={{ fontSize: 48 }}>🌟</Text>
            <Text style={styles.emptyText}>Sin servicios para hoy</Text>
          </View>
        }
        renderItem={({ item, index }) => (
          <TouchableOpacity
            style={styles.jobCard}
            onPress={() => navigation.navigate('JobDetail', { reservationId: item.id })}
          >
            <View style={styles.jobIndex}>
              <Text style={styles.jobIndexText}>{index + 1}</Text>
            </View>
            <View style={styles.jobInfo}>
              <View style={styles.jobRow}>
                <Text style={styles.jobService}>{item.serviceTypeName}</Text>
                <View style={[styles.pill, { backgroundColor: STATUS_COLORS[item.status] + '20' }]}>
                  <Text style={[styles.pillText, { color: STATUS_COLORS[item.status] }]}>{STATUS_LABELS[item.status]}</Text>
                </View>
              </View>
              <Text style={styles.jobMeta}>{item.vehicleSnapshot.makeName} {item.vehicleSnapshot.modelName}</Text>
              <Text style={styles.jobMeta}>
                📍 {item.addressSnapshot.street} {item.addressSnapshot.exteriorNumber}, {item.addressSnapshot.neighborhood}
              </Text>
              <Text style={styles.jobMeta}>🕐 {item.timeWindowLabel}</Text>
              <Text style={styles.jobPrice}>${item.priceMXN} MXN · {item.paymentMethod === 'cash' ? '💵 Efectivo' : '💳 Tarjeta'}</Text>
            </View>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  header: { backgroundColor: '#059669', padding: 16, paddingTop: 8 },
  headerTitle: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  headerDate: { color: '#a7f3d0', fontSize: 13 },
  headerCount: { color: '#d1fae5', fontSize: 13, marginTop: 2 },
  jobCard: { backgroundColor: '#fff', borderRadius: 12, marginBottom: 12, flexDirection: 'row', overflow: 'hidden', elevation: 2 },
  jobIndex: { backgroundColor: '#059669', width: 40, justifyContent: 'center', alignItems: 'center' },
  jobIndexText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  jobInfo: { flex: 1, padding: 14 },
  jobRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  jobService: { fontSize: 15, fontWeight: '600', color: '#111827', flex: 1 },
  jobMeta: { fontSize: 13, color: '#6b7280', marginTop: 3 },
  jobPrice: { fontSize: 14, fontWeight: '600', color: '#059669', marginTop: 6 },
  pill: { borderRadius: 12, paddingHorizontal: 8, paddingVertical: 2 },
  pillText: { fontSize: 11, fontWeight: '600' },
  empty: { alignItems: 'center', paddingTop: 60 },
  emptyText: { fontSize: 16, color: '#9ca3af', marginTop: 12 },
});
