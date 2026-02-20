'use client';

import { useEffect, useState } from 'react';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { AdminLayout } from '@/components/ui/AdminLayout';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

interface ReportData {
  revenueByService: Array<{ name: string; revenue: number; count: number }>;
  reservationsByStatus: Array<{ status: string; count: number }>;
  totalRevenue: number;
  totalCompleted: number;
  totalCancelled: number;
}

const STATUS_LABELS: Record<string, string> = {
  completado: 'Completada', cancelled: 'Cancelada', pending: 'Pendiente',
  assigned: 'Asignada', en_camino: 'En camino', en_progreso: 'En progreso',
};

export default function ReportsPage() {
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [dateFrom, setDateFrom] = useState(() => {
    const d = new Date(); d.setDate(d.getDate() - 30);
    return d.toISOString().split('T')[0];
  });
  const [dateTo, setDateTo] = useState(() => new Date().toISOString().split('T')[0]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const snap = await getDocs(query(
        collection(db, 'reservations'),
        where('requestedDate', '>=', dateFrom),
        where('requestedDate', '<=', dateTo),
        orderBy('requestedDate', 'asc')
      ));

      const reservations = snap.docs.map(d => d.data() as { serviceTypeName: string; status: string; priceMXN: number });
      const serviceMap: Record<string, { revenue: number; count: number }> = {};
      const statusMap: Record<string, number> = {};
      let totalRevenue = 0;
      let totalCompleted = 0;
      let totalCancelled = 0;

      for (const r of reservations) {
        if (!serviceMap[r.serviceTypeName]) serviceMap[r.serviceTypeName] = { revenue: 0, count: 0 };
        if (r.status === 'completado') {
          serviceMap[r.serviceTypeName].revenue += r.priceMXN ?? 0;
          serviceMap[r.serviceTypeName].count += 1;
          totalRevenue += r.priceMXN ?? 0;
          totalCompleted++;
        }
        if (r.status === 'cancelled') totalCancelled++;
        statusMap[r.status] = (statusMap[r.status] ?? 0) + 1;
      }

      setData({
        revenueByService: Object.entries(serviceMap).map(([name, v]) => ({ name: name.replace('SCW ', ''), ...v })),
        reservationsByStatus: Object.entries(statusMap).map(([status, count]) => ({ status: STATUS_LABELS[status] ?? status, count })),
        totalRevenue, totalCompleted, totalCancelled,
      });
      setLoading(false);
    };
    load().catch(console.error);
  }, [dateFrom, dateTo]);

  return (
    <AdminLayout>
      <div className="p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
          <h1 className="text-2xl font-bold text-gray-900">Reportes</h1>
          <div className="flex gap-2 items-center text-sm">
            <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2" />
            <span className="text-gray-400">al</span>
            <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2" />
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <p className="text-sm text-gray-500">Ingresos totales</p>
            <p className="text-3xl font-bold text-gray-900 mt-1">
              {loading ? '—' : `$${data?.totalRevenue.toLocaleString('es-MX')} MXN`}
            </p>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <p className="text-sm text-gray-500">Servicios completados</p>
            <p className="text-3xl font-bold text-emerald-600 mt-1">{loading ? '—' : data?.totalCompleted}</p>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <p className="text-sm text-gray-500">Cancelaciones</p>
            <p className="text-3xl font-bold text-red-500 mt-1">{loading ? '—' : data?.totalCancelled}</p>
          </div>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <h2 className="font-semibold text-gray-900 mb-4">Ingresos por Servicio</h2>
            {!loading && data && (
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={data.revenueByService} margin={{ left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v: number) => [`$${v.toLocaleString('es-MX')}`, 'Ingreso']} />
                  <Bar dataKey="revenue" fill="#1a56db" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <h2 className="font-semibold text-gray-900 mb-4">Reservaciones por Estado</h2>
            {!loading && data && (
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={data.reservationsByStatus} margin={{ left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                  <XAxis dataKey="status" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#059669" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
