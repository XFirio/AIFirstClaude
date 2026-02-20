import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Linking, ActivityIndicator } from 'react-native';
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { useAuthStore } from '../../store/authStore';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { WasherStackParams } from '../../navigation/WasherNavigator';

type Nav = NativeStackNavigationProp<WasherStackParams>;

interface RoutePlan {
  id: string;
  date: string;
  mapsLink: string;
  editedOrder?: string[];
  optimizedOrder: string[];
}

export function RouteScreen() {
  const { user } = useAuthStore();
  const navigation = useNavigation<Nav>();
  const [today] = useState(new Date().toISOString().split('T')[0]);
  const [routePlan, setRoutePlan] = useState<RoutePlan | null>(null);
  const [jobs, setJobs] = useState<Record<string, Record<string, unknown>>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, 'routePlans'),
      where('washerId', '==', user.uid),
      where('date', '==', today),
      orderBy('createdAt', 'desc')
    );
    return onSnapshot(q, snap => {
      if (!snap.empty) {
        setRoutePlan({ id: snap.docs[0].id, ...snap.docs[0].data() } as RoutePlan);
      }
      setLoading(false);
    });
  }, [user, today]);

  useEffect(() => {
    if (!user || !routePlan) return;
    const q = query(
      collection(db, 'reservations'),
      where('assignedWasherId', '==', user.uid),
      where('requestedDate', '==', today)
    );
    return onSnapshot(q, snap => {
      const jobMap: Record<string, Record<string, unknown>> = {};
      snap.docs.forEach(d => { jobMap[d.id] = { id: d.id, ...d.data() }; });
      setJobs(jobMap);
    });
  }, [user, today, routePlan]);

  const openFullRoute = () => {
    if (routePlan?.mapsLink) {
      Linking.openURL(routePlan.mapsLink);
    }
  };

  const stopOrder = routePlan?.editedOrder ?? routePlan?.optimizedOrder ?? [];

  if (loading) return <ActivityIndicator style={{ flex: 1 }} color="#059669" />;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Ruta del día</Text>
        <Text style={styles.headerDate}>{today}</Text>
      </View>

      {!routePlan ? (
        <View style={styles.empty}>
          <Text style={{ fontSize: 48 }}>🗺</Text>
          <Text style={styles.emptyText}>No hay ruta asignada para hoy</Text>
          <Text style={styles.emptySubtext}>El despachador asignará tu ruta</Text>
        </View>
      ) : (
        <>
          {/* Open full route in Google Maps */}
          <TouchableOpacity style={styles.fullRouteButton} onPress={openFullRoute}>
            <Text style={styles.fullRouteText}>🗺 Abrir Ruta Completa en Google Maps</Text>
          </TouchableOpacity>

          {/* Stops */}
          <Text style={styles.sectionTitle}>Paradas ({stopOrder.length})</Text>
          {stopOrder.map((resId, index) => {
            const job = jobs[resId];
            if (!job) return null;
            const addr = job['addressSnapshot'] as Record<string, string>;
            const vs = job['vehicleSnapshot'] as Record<string, string>;
            const status = job['status'] as string;
            const isDone = status === 'completado';

            return (
              <TouchableOpacity
                key={resId}
                style={[styles.stopCard, isDone && styles.stopCardDone]}
                onPress={() => navigation.navigate('JobDetail', { reservationId: resId })}
              >
                <View style={styles.stopNumber}>
                  <Text style={[styles.stopNumberText, isDone && styles.stopNumberDone]}>
                    {isDone ? '✓' : index + 1}
                  </Text>
                </View>
                <View style={styles.stopInfo}>
                  <Text style={[styles.stopService, isDone && styles.stopTextDone]}>
                    {job['serviceTypeName'] as string}
                  </Text>
                  <Text style={styles.stopMeta}>{vs?.['makeName']} {vs?.['modelName']}</Text>
                  <Text style={styles.stopMeta}>
                    {addr?.['street']} {addr?.['exteriorNumber']}, {addr?.['neighborhood']}
                  </Text>
                  <Text style={styles.stopTime}>{job['timeWindowLabel'] as string}</Text>
                </View>
                <TouchableOpacity
                  style={styles.navIcon}
                  onPress={() => {
                    const geo = job['geoPoint'] as { lat: number; lng: number };
                    if (geo) Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${geo.lat},${geo.lng}&travelmode=driving`);
                  }}
                >
                  <Text style={styles.navIconText}>🗺</Text>
                </TouchableOpacity>
              </TouchableOpacity>
            );
          })}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  content: { paddingBottom: 32 },
  header: { backgroundColor: '#059669', padding: 16 },
  headerTitle: { color: '#fff', fontSize: 20, fontWeight: 'bold' },
  headerDate: { color: '#a7f3d0', fontSize: 13, marginTop: 2 },
  fullRouteButton: { backgroundColor: '#1a56db', margin: 16, borderRadius: 10, padding: 14, alignItems: 'center' },
  fullRouteText: { color: '#fff', fontWeight: 'bold', fontSize: 15 },
  sectionTitle: { fontSize: 14, fontWeight: '600', color: '#6b7280', paddingHorizontal: 16, marginBottom: 8 },
  stopCard: {
    backgroundColor: '#fff', marginHorizontal: 16, marginBottom: 10,
    borderRadius: 12, flexDirection: 'row', alignItems: 'center',
    overflow: 'hidden', elevation: 2,
  },
  stopCardDone: { opacity: 0.6 },
  stopNumber: { backgroundColor: '#059669', width: 44, alignSelf: 'stretch', justifyContent: 'center', alignItems: 'center' },
  stopNumberText: { color: '#fff', fontWeight: 'bold', fontSize: 18 },
  stopNumberDone: { fontSize: 20 },
  stopInfo: { flex: 1, padding: 12 },
  stopService: { fontSize: 15, fontWeight: '600', color: '#111827' },
  stopTextDone: { color: '#9ca3af', textDecorationLine: 'line-through' },
  stopMeta: { fontSize: 12, color: '#6b7280', marginTop: 2 },
  stopTime: { fontSize: 13, color: '#1a56db', fontWeight: '600', marginTop: 4 },
  navIcon: { padding: 16 },
  navIconText: { fontSize: 22 },
  empty: { alignItems: 'center', paddingTop: 80 },
  emptyText: { fontSize: 16, color: '#9ca3af', marginTop: 12, fontWeight: '600' },
  emptySubtext: { fontSize: 13, color: '#d1d5db', marginTop: 6 },
});
