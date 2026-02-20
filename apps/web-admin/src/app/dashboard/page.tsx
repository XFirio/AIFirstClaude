'use client';

import { useEffect, useState } from 'react';
import { collection, query, where, getCountFromServer, orderBy, limit, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { AdminLayout } from '@/components/ui/AdminLayout';

interface Stats {
  totalToday: number;
  pendingAssignment: number;
  inProgress: number;
  completedToday: number;
  cancelledToday: number;
}

interface RecentReservation {
  id: string;
  serviceTypeName: string;
  requestedDate: string;
  timeWindowLabel: string;
  status: string;
  priceMXN: number;
  customerName?: string;
}

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  confirmed: 'bg-blue-100 text-blue-800',
  assigned: 'bg-purple-100 text-purple-800',
  en_camino: 'bg-cyan-100 text-cyan-800',
  en_progreso: 'bg-green-100 text-green-800',
  completado: 'bg-emerald-100 text-emerald-800',
  cancelled: 'bg-red-100 text-red-800',
};
const STATUS_LABELS: Record<string, string> = {
  pending: 'Pendiente', confirmed: 'Confirmada', assigned: 'Asignada',
  en_camino: 'En camino', en_progreso: 'En progreso', completado: 'Completada',
  cancelled: 'Cancelada',
};

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats>({ totalToday: 0, pendingAssignment: 0, inProgress: 0, completedToday: 0, cancelledToday: 0 });
  const [recent, setRecent] = useState<RecentReservation[]>([]);
  const [loading, setLoading] = useState(true);
  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    const loadStats = async () => {
      const [totalSnap, pendingSnap, inProgressSnap, completedSnap, cancelledSnap, recentSnap] =
        await Promise.all([
          getCountFromServer(query(collection(db, 'reservations'), where('requestedDate', '==', today))),
          getCountFromServer(query(collection(db, 'reservations'), where('status', '==', 'pending'))),
          getCountFromServer(query(collection(db, 'reservations'), where('status', 'in', ['en_camino', 'en_progreso']))),
          getCountFromServer(query(collection(db, 'reservations'), where('status', '==', 'completado'), where('requestedDate', '==', today))),
          getCountFromServer(query(collection(db, 'reservations'), where('status', '==', 'cancelled'), where('requestedDate', '==', today))),
          getDocs(query(collection(db, 'reservations'), orderBy('createdAt', 'desc'), limit(10))),
        ]);

      setStats({
        totalToday: totalSnap.data().count,
        pendingAssignment: pendingSnap.data().count,
        inProgress: inProgressSnap.data().count,
        completedToday: completedSnap.data().count,
        cancelledToday: cancelledSnap.data().count,
      });
      setRecent(recentSnap.docs.map(d => ({ id: d.id, ...d.data() }) as RecentReservation));
      setLoading(false);
    };
    loadStats().catch(console.error);
  }, [today]);

  const statCards = [
    { label: 'Servicios hoy', value: stats.totalToday, icon: '📋', color: 'blue' },
    { label: 'Por asignar', value: stats.pendingAssignment, icon: '⏳', color: 'yellow' },
    { label: 'En progreso', value: stats.inProgress, icon: '🧹', color: 'green' },
    { label: 'Completados hoy', value: stats.completedToday, icon: '✅', color: 'emerald' },
    { label: 'Cancelados hoy', value: stats.cancelledToday, icon: '❌', color: 'red' },
  ];

  return (
    <AdminLayout>
      <div className="p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500 text-sm mt-1">{new Date().toLocaleDateString('es-MX', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
          {statCards.map((s) => (
            <div key={s.label} className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
              <div className="flex items-center justify-between mb-2">
                <span className="text-2xl">{s.icon}</span>
              </div>
              <p className="text-3xl font-bold text-gray-900">{loading ? '—' : s.value}</p>
              <p className="text-xs text-gray-500 mt-1">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Recent reservations */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100">
          <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
            <h2 className="font-semibold text-gray-900">Últimas Reservaciones</h2>
            <a href="/reservations" className="text-sm text-blue-600 hover:underline">Ver todas →</a>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-left">
                  <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Servicio</th>
                  <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Fecha / Horario</th>
                  <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Estado</th>
                  <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Precio</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {recent.map((r) => (
                  <tr key={r.id} className="hover:bg-gray-50 cursor-pointer" onClick={() => window.location.href = `/reservations/${r.id}`}>
                    <td className="px-6 py-4 font-medium text-gray-900">{r.serviceTypeName}</td>
                    <td className="px-6 py-4 text-gray-500">{r.requestedDate} · {r.timeWindowLabel}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[r.status] ?? 'bg-gray-100 text-gray-600'}`}>
                        {STATUS_LABELS[r.status] ?? r.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-medium">${r.priceMXN} MXN</td>
                  </tr>
                ))}
                {!loading && recent.length === 0 && (
                  <tr><td colSpan={4} className="px-6 py-8 text-center text-gray-400">Sin reservaciones</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
