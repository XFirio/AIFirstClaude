'use client';

import { useEffect, useState } from 'react';
import { collection, query, orderBy, limit, onSnapshot, startAfter, getDocs, DocumentSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { AdminLayout } from '@/components/ui/AdminLayout';

interface AuditLog {
  id: string; actorName: string; actionType: string;
  entityType: string; entityId: string; description: string;
  createdAt?: { toDate: () => Date };
}

const ACTION_COLORS: Record<string, string> = {
  'reservation.assigned': 'bg-purple-100 text-purple-700',
  'reservation.cancelled': 'bg-red-100 text-red-700',
  'pricing.updated': 'bg-yellow-100 text-yellow-700',
  'config.updated': 'bg-blue-100 text-blue-700',
  'route.plan.created': 'bg-green-100 text-green-700',
  'user.role.changed': 'bg-orange-100 text-orange-700',
};

const PAGE_SIZE = 20;

export default function AuditPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(PAGE_SIZE));
    return onSnapshot(q, snap => {
      setLogs(snap.docs.map(d => ({ id: d.id, ...d.data() }) as AuditLog));
      setLoading(false);
    });
  }, []);

  return (
    <AdminLayout>
      <div className="p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Registro de Auditoría</h1>
          <p className="text-gray-500 text-sm mt-1">Historial de acciones administrativas</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50">
                  {['Fecha/Hora', 'Administrador', 'Acción', 'Entidad', 'Descripción'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {logs.map(log => (
                  <tr key={log.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-gray-400 text-xs whitespace-nowrap">
                      {log.createdAt?.toDate?.().toLocaleString('es-MX') ?? '—'}
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-900 text-xs">{log.actorName}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${ACTION_COLORS[log.actionType] ?? 'bg-gray-100 text-gray-600'}`}>
                        {log.actionType}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs">
                      <span className="font-mono">{log.entityType}/{log.entityId.slice(0, 8)}...</span>
                    </td>
                    <td className="px-4 py-3 text-gray-600 text-xs max-w-xs truncate">{log.description}</td>
                  </tr>
                ))}
                {!loading && logs.length === 0 && (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">Sin registros de auditoría</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
