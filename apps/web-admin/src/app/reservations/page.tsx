'use client';

import { useEffect, useState, useCallback } from 'react';
import { collection, query, where, orderBy, onSnapshot, getDocs, QueryConstraint } from 'firebase/firestore';
import { db, adminApi } from '@/lib/firebase';
import { AdminLayout } from '@/components/ui/AdminLayout';

interface Reservation {
  id: string; serviceTypeName: string; requestedDate: string;
  timeWindowLabel: string; status: string; priceMXN: number;
  assignedWasherId?: string; paymentMethod: string; durationMinutes: number;
  vehicleSnapshot: { makeName: string; modelName: string };
  addressSnapshot: { municipality: string };
  scheduledStart?: { toDate: () => Date };
}

interface Washer { id: string; name: string; }

const STATUS_LABELS: Record<string, string> = {
  pending: 'Pendiente', confirmed: 'Confirmada', assigned: 'Asignada',
  en_camino: 'En camino', en_progreso: 'En progreso', completado: 'Completada',
  cancelled: 'Cancelada', no_show: 'No presentó',
};
const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800', confirmed: 'bg-blue-100 text-blue-800',
  assigned: 'bg-purple-100 text-purple-800', en_camino: 'bg-cyan-100 text-cyan-800',
  en_progreso: 'bg-green-100 text-green-800', completado: 'bg-emerald-100 text-emerald-800',
  cancelled: 'bg-red-100 text-red-800', no_show: 'bg-gray-100 text-gray-600',
};

export default function ReservationsPage() {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [washers, setWashers] = useState<Washer[]>([]);
  const [filterStatus, setFilterStatus] = useState('');
  const [filterDate, setFilterDate] = useState(new Date().toISOString().split('T')[0]);
  const [selected, setSelected] = useState<Reservation | null>(null);
  const [assignWasherId, setAssignWasherId] = useState('');
  const [scheduledStart, setScheduledStart] = useState('');
  const [assigning, setAssigning] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getDocs(collection(db, 'washerProfiles')).then(snap => {
      const ids = snap.docs.map(d => d.id);
      getDocs(collection(db, 'users')).then(usersSnap => {
        const userMap = Object.fromEntries(usersSnap.docs.map(d => [d.id, d.data()['name'] as string]));
        setWashers(ids.map(id => ({ id, name: userMap[id] ?? id })));
      });
    });
  }, []);

  useEffect(() => {
    const constraints: QueryConstraint[] = [orderBy('createdAt', 'desc')];
    if (filterDate) constraints.unshift(where('requestedDate', '==', filterDate));
    if (filterStatus) constraints.unshift(where('status', '==', filterStatus));
    const q = query(collection(db, 'reservations'), ...constraints);
    const unsub = onSnapshot(q, snap => {
      setReservations(snap.docs.map(d => ({ id: d.id, ...d.data() }) as Reservation));
      setLoading(false);
    });
    return unsub;
  }, [filterStatus, filterDate]);

  const handleAssign = async () => {
    if (!selected || !assignWasherId || !scheduledStart) return;
    setAssigning(true);
    try {
      const fn = adminApi.assignWasher();
      await fn({ reservationId: selected.id, washerId: assignWasherId, scheduledStart });
      setSelected(null);
      setAssignWasherId('');
      setScheduledStart('');
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Error al asignar');
    } finally {
      setAssigning(false);
    }
  };

  return (
    <AdminLayout>
      <div className="p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
          <h1 className="text-2xl font-bold text-gray-900">Reservaciones</h1>
          <div className="flex gap-2 flex-wrap">
            <input type="date" value={filterDate} onChange={e => setFilterDate(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm" />
            <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm">
              <option value="">Todos los estados</option>
              {Object.entries(STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-left">
                  {['Servicio', 'Vehículo', 'Municipio', 'Horario', 'Estado', 'Precio', 'Acción'].map(h => (
                    <th key={h} className="px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {reservations.map(r => (
                  <tr key={r.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-900">{r.serviceTypeName}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{r.vehicleSnapshot.makeName} {r.vehicleSnapshot.modelName}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{r.addressSnapshot?.municipality}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{r.timeWindowLabel}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[r.status] ?? 'bg-gray-100 text-gray-600'}`}>
                        {STATUS_LABELS[r.status] ?? r.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium">${r.priceMXN}</td>
                    <td className="px-4 py-3">
                      {['pending', 'confirmed'].includes(r.status) && (
                        <button
                          onClick={() => setSelected(r)}
                          className="text-xs bg-blue-600 text-white px-3 py-1.5 rounded-lg hover:bg-blue-700"
                        >
                          Asignar
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {!loading && reservations.length === 0 && (
                  <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">Sin resultados</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Assign modal */}
        {selected && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-2xl p-6 w-full max-w-md mx-4 shadow-xl">
              <h2 className="text-lg font-bold mb-4">Asignar Lavador</h2>
              <p className="text-sm text-gray-600 mb-4">
                {selected.serviceTypeName} · {selected.requestedDate} · {selected.timeWindowLabel}
              </p>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Lavador</label>
                  <select value={assignWasherId} onChange={e => setAssignWasherId(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm">
                    <option value="">Seleccionar lavador...</option>
                    {washers.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Inicio programado</label>
                  <input type="datetime-local" value={scheduledStart} onChange={e => setScheduledStart(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <button onClick={() => setSelected(null)}
                  className="flex-1 border border-gray-300 rounded-lg py-2 text-sm font-medium">
                  Cancelar
                </button>
                <button onClick={handleAssign} disabled={assigning || !assignWasherId || !scheduledStart}
                  className="flex-1 bg-blue-600 text-white rounded-lg py-2 text-sm font-medium disabled:opacity-50">
                  {assigning ? 'Asignando...' : 'Confirmar'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
