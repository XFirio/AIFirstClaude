import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Alert,
} from 'react-native';
import { useAuthStore } from '../../store/authStore';
import { api } from '../../services/firebase';

type Step = 'vehicle' | 'service' | 'datetime' | 'payment' | 'confirm';

interface CatalogData {
  serviceTypes: Array<{ id: string; name: string; description: string; priceMXN?: number }>;
  timeWindows: Array<{ id: string; label: string; startTime: string }>;
  pricing: Array<{ id: string; serviceTypeId: string; sizeCategoryId: string; priceMXN: number }>;
}

interface Vehicle {
  id: string;
  makeName: string;
  modelName: string;
  sizeCategoryId: string;
  color?: string;
  licensePlate?: string;
}

export function BookingScreen() {
  const { user } = useAuthStore();
  const [step, setStep] = useState<Step>('vehicle');
  const [catalogs, setCatalogs] = useState<CatalogData | null>(null);
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [selectedService, setSelectedService] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedWindow, setSelectedWindow] = useState<string>('');
  const [availableWindows, setAvailableWindows] = useState<string[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card'>('cash');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Placeholder vehicles (would come from customerProfile)
  const [vehicles] = useState<Vehicle[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const fn = api.getCatalogs();
        const result = await fn({});
        setCatalogs(result.data as CatalogData);
      } catch (err) {
        Alert.alert('Error', 'No se pudieron cargar los catálogos');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const loadAvailability = async (date: string) => {
    if (!selectedVehicle || !selectedService) return;
    try {
      const fn = api.getAvailability();
      const result = await fn({
        requestedDate: date,
        serviceTypeId: selectedService,
        sizeCategoryId: selectedVehicle.sizeCategoryId,
      });
      const data = result.data as { availableWindowIds: string[] };
      setAvailableWindows(data.availableWindowIds ?? []);
    } catch {
      Alert.alert('Error', 'No se pudo consultar disponibilidad');
    }
  };

  const getPrice = (): number => {
    if (!catalogs || !selectedService || !selectedVehicle) return 0;
    const entry = catalogs.pricing.find(
      p => p.serviceTypeId === selectedService && p.sizeCategoryId === selectedVehicle.sizeCategoryId
    );
    return entry?.priceMXN ?? 0;
  };

  const handleSubmit = async () => {
    if (!selectedVehicle || !selectedService || !selectedDate || !selectedWindow) {
      Alert.alert('Información incompleta', 'Por favor completa todos los campos');
      return;
    }
    setSubmitting(true);
    try {
      const fn = api.createReservation();
      await fn({
        vehicleId: selectedVehicle.id,
        serviceTypeId: selectedService,
        sizeCategoryId: selectedVehicle.sizeCategoryId,
        requestedDate: selectedDate,
        timeWindowId: selectedWindow,
        address: {
          street: 'Calle Ejemplo',
          exteriorNumber: '1',
          neighborhood: 'Colonia Ejemplo',
          municipality: 'CDMX',
          state: 'Ciudad de México',
          postalCode: '06600',
        },
        geoPoint: { lat: 19.4326, lng: -99.1332 },
        paymentMethod,
      });
      Alert.alert('¡Reservación creada!', 'Tu lavado ha sido agendado exitosamente.', [
        { text: 'OK', onPress: () => setStep('vehicle') },
      ]);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al crear la reservación';
      Alert.alert('Error', msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="#1a56db" />
        <Text style={styles.loaderText}>Cargando catálogos...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Progress indicator */}
      <View style={styles.progressRow}>
        {(['vehicle', 'service', 'datetime', 'payment', 'confirm'] as Step[]).map((s, i) => (
          <View key={s} style={[styles.progressDot, step === s && styles.progressDotActive,
            ['vehicle', 'service', 'datetime', 'payment', 'confirm'].indexOf(step) > i && styles.progressDotDone]} />
        ))}
      </View>

      {/* Step: Select Vehicle */}
      {step === 'vehicle' && (
        <View>
          <Text style={styles.stepTitle}>1. Selecciona tu vehículo</Text>
          {vehicles.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>🚗</Text>
              <Text style={styles.emptyText}>No tienes vehículos guardados</Text>
              <Text style={styles.emptySubtext}>Ve a Perfil para agregar un vehículo</Text>
            </View>
          ) : (
            vehicles.map(v => (
              <TouchableOpacity
                key={v.id}
                style={[styles.optionCard, selectedVehicle?.id === v.id && styles.optionCardSelected]}
                onPress={() => setSelectedVehicle(v)}
              >
                <Text style={styles.optionTitle}>{v.makeName} {v.modelName}</Text>
                <Text style={styles.optionSub}>{v.color} · {v.licensePlate}</Text>
              </TouchableOpacity>
            ))
          )}
          <TouchableOpacity
            style={[styles.nextButton, !selectedVehicle && styles.nextButtonDisabled]}
            onPress={() => setStep('service')}
            disabled={!selectedVehicle}
          >
            <Text style={styles.nextButtonText}>Siguiente →</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Step: Select Service */}
      {step === 'service' && (
        <View>
          <Text style={styles.stepTitle}>2. Selecciona el servicio</Text>
          {catalogs?.serviceTypes.map(s => {
            const price = catalogs.pricing.find(
              p => p.serviceTypeId === s.id && p.sizeCategoryId === selectedVehicle?.sizeCategoryId
            );
            return (
              <TouchableOpacity
                key={s.id}
                style={[styles.optionCard, selectedService === s.id && styles.optionCardSelected]}
                onPress={() => setSelectedService(s.id)}
              >
                <View style={styles.serviceRow}>
                  <Text style={styles.optionTitle}>{s.name}</Text>
                  {price && <Text style={styles.priceTag}>${price.priceMXN}</Text>}
                </View>
                <Text style={styles.optionSub}>{s.description}</Text>
              </TouchableOpacity>
            );
          })}
          <View style={styles.navRow}>
            <TouchableOpacity style={styles.backButton} onPress={() => setStep('vehicle')}>
              <Text style={styles.backButtonText}>← Atrás</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.nextButton, !selectedService && styles.nextButtonDisabled]}
              onPress={() => setStep('datetime')}
              disabled={!selectedService}
            >
              <Text style={styles.nextButtonText}>Siguiente →</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Step: Date & Window */}
      {step === 'datetime' && (
        <View>
          <Text style={styles.stepTitle}>3. Fecha y Horario</Text>
          {/* Date picker - simplified for MVP */}
          <Text style={styles.label}>Fecha (YYYY-MM-DD)</Text>
          <TouchableOpacity
            style={styles.datePicker}
            onPress={() => {
              const today = new Date();
              const tomorrow = new Date(today);
              tomorrow.setDate(tomorrow.getDate() + 1);
              const dateStr = tomorrow.toISOString().split('T')[0];
              setSelectedDate(dateStr);
              loadAvailability(dateStr);
            }}
          >
            <Text style={styles.datePickerText}>{selectedDate || 'Toca para seleccionar mañana'}</Text>
          </TouchableOpacity>

          {availableWindows.length > 0 && (
            <>
              <Text style={styles.label}>Horario disponible</Text>
              {catalogs?.timeWindows
                .filter(tw => availableWindows.includes(tw.id))
                .map(tw => (
                  <TouchableOpacity
                    key={tw.id}
                    style={[styles.optionCard, selectedWindow === tw.id && styles.optionCardSelected]}
                    onPress={() => setSelectedWindow(tw.id)}
                  >
                    <Text style={styles.optionTitle}>{tw.label}</Text>
                  </TouchableOpacity>
                ))}
            </>
          )}
          {selectedDate && availableWindows.length === 0 && (
            <Text style={styles.noWindows}>No hay horarios disponibles para esta fecha</Text>
          )}

          <View style={styles.navRow}>
            <TouchableOpacity style={styles.backButton} onPress={() => setStep('service')}>
              <Text style={styles.backButtonText}>← Atrás</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.nextButton, (!selectedDate || !selectedWindow) && styles.nextButtonDisabled]}
              onPress={() => setStep('payment')}
              disabled={!selectedDate || !selectedWindow}
            >
              <Text style={styles.nextButtonText}>Siguiente →</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Step: Payment */}
      {step === 'payment' && (
        <View>
          <Text style={styles.stepTitle}>4. Forma de pago</Text>
          {(['cash', 'card'] as const).map(method => (
            <TouchableOpacity
              key={method}
              style={[styles.optionCard, paymentMethod === method && styles.optionCardSelected]}
              onPress={() => setPaymentMethod(method)}
            >
              <Text style={styles.optionTitle}>{method === 'cash' ? '💵 Efectivo' : '💳 Tarjeta'}</Text>
              <Text style={styles.optionSub}>
                {method === 'cash' ? 'Pago en efectivo al lavador' : 'Pago seguro con tarjeta'}
              </Text>
            </TouchableOpacity>
          ))}
          <View style={styles.navRow}>
            <TouchableOpacity style={styles.backButton} onPress={() => setStep('datetime')}>
              <Text style={styles.backButtonText}>← Atrás</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.nextButton} onPress={() => setStep('confirm')}>
              <Text style={styles.nextButtonText}>Siguiente →</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Step: Confirm */}
      {step === 'confirm' && (
        <View>
          <Text style={styles.stepTitle}>5. Confirmar reservación</Text>
          <View style={styles.summaryCard}>
            <Row label="Vehículo" value={`${selectedVehicle?.makeName} ${selectedVehicle?.modelName}`} />
            <Row label="Servicio" value={catalogs?.serviceTypes.find(s => s.id === selectedService)?.name ?? ''} />
            <Row label="Fecha" value={selectedDate} />
            <Row label="Horario" value={catalogs?.timeWindows.find(tw => tw.id === selectedWindow)?.label ?? ''} />
            <Row label="Pago" value={paymentMethod === 'cash' ? 'Efectivo' : 'Tarjeta'} />
            <View style={styles.divider} />
            <Row label="Total" value={`$${getPrice()} MXN`} bold />
          </View>

          <TouchableOpacity
            style={[styles.confirmButton, submitting && styles.nextButtonDisabled]}
            onPress={handleSubmit}
            disabled={submitting}
          >
            <Text style={styles.confirmButtonText}>
              {submitting ? 'Creando reservación...' : '✓ Confirmar Reservación'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.backButton} onPress={() => setStep('payment')}>
            <Text style={styles.backButtonText}>← Atrás</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8 }}>
      <Text style={{ color: '#6b7280', fontSize: 14 }}>{label}</Text>
      <Text style={{ color: '#111827', fontSize: 14, fontWeight: bold ? 'bold' : '400' }}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  content: { padding: 16 },
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loaderText: { marginTop: 12, color: '#6b7280' },
  progressRow: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginBottom: 24 },
  progressDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#d1d5db' },
  progressDotActive: { backgroundColor: '#1a56db', width: 24 },
  progressDotDone: { backgroundColor: '#3b82f6' },
  stepTitle: { fontSize: 18, fontWeight: 'bold', color: '#111827', marginBottom: 16 },
  optionCard: {
    backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 10,
    borderWidth: 2, borderColor: 'transparent',
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
  },
  optionCardSelected: { borderColor: '#1a56db', backgroundColor: '#eff6ff' },
  optionTitle: { fontSize: 16, fontWeight: '600', color: '#111827' },
  optionSub: { fontSize: 13, color: '#6b7280', marginTop: 4 },
  serviceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  priceTag: { fontSize: 16, fontWeight: 'bold', color: '#1a56db' },
  nextButton: { backgroundColor: '#1a56db', borderRadius: 8, padding: 14, alignItems: 'center', flex: 1 },
  nextButtonDisabled: { opacity: 0.4 },
  nextButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 15 },
  backButton: { borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, padding: 14, alignItems: 'center', flex: 1 },
  backButtonText: { color: '#374151', fontWeight: '600', fontSize: 15 },
  navRow: { flexDirection: 'row', gap: 10, marginTop: 8 },
  label: { fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 8, marginTop: 16 },
  datePicker: { backgroundColor: '#fff', borderRadius: 8, padding: 14, borderWidth: 1, borderColor: '#d1d5db' },
  datePickerText: { fontSize: 15, color: '#374151' },
  noWindows: { textAlign: 'center', color: '#9ca3af', padding: 16 },
  summaryCard: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 16 },
  divider: { height: 1, backgroundColor: '#e5e7eb', marginVertical: 8 },
  confirmButton: { backgroundColor: '#059669', borderRadius: 8, padding: 16, alignItems: 'center', marginBottom: 10 },
  confirmButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  emptyState: { alignItems: 'center', padding: 40 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyText: { fontSize: 16, fontWeight: '600', color: '#374151' },
  emptySubtext: { fontSize: 13, color: '#9ca3af', marginTop: 4 },
});
