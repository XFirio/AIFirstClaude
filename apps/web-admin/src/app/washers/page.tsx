'use client';

import { useEffect, useState } from 'react';
import { collection, query, onSnapshot, doc, updateDoc, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { AdminLayout } from '@/components/ui/AdminLayout';

interface Washer {
  id: string; name: string; email: string; phone: string;
  active: boolean; shiftSchedule: Array<{ dayOfWeek: number; startTime: string; endTime: string; active: boolean }>;
  exceptions: Array<{ id: string; date: string; type: string; justification: string }>;
}

const DOW_LABELS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

export default function WashersPage() {
  const [washers, setWashers] = useState<Washer[]>([]);
  const [selected, setSelected] = useState<Washer | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'washerProfiles'));
    return onSnapshot(q, async snap => {
      const usersSnap = await getDocs(collection(db, 'users'));
      const userMap = Object.fromEntries(usersSnap.docs.map(d => [d.id, d.data()]));
      const data = snap.docs.map(d => ({
        id: d.id,
        name: (userMap[d.id]?.['name'] as string) ?? 'Sin nombre',
        email: (userMap[d.id]?.['email'] as string) ?? '',
        phone: (userMap[d.id]?.['phone'] as string) ?? '',
        ...d.data(),
      } as Washer));
      setWashers(data);
      setLoading(false);
    });
  }, []);

  const toggleActive = async (washerId: string, active: boolean) => {
    await updateDoc(doc(db, 'washerProfiles', washerId), { active: !active });
  };

  return (
    <AdminLayout>
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Lavadores</h1>
          <span className="text-sm text-gray-500">{washers.filter(w => w.active).length} activos de {washers.length}</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {washers.map(w => (
            <div key={w.id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-semibold text-gray-900">{w.name}</h3>
                  <p className="text-sm text-gray-500">{w.email}</p>
                  <p className="text-sm text-gray-500">{w.phone}</p>
                </div>
                <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${w.active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                  {w.active ? 'Activo' : 'Inactivo'}
                </span>
              </div>
              {/* Shift summary */}
              <div className="flex flex-wrap gap-1 mb-3">
                {w.shiftSchedule?.filter(s => s.active).map(s => (
                  <span key={s.dayOfWeek} className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded">
                    {DOW_LABELS[s.dayOfWeek]} {s.startTime}-{s.endTime}
                  </span>
                ))}
                {(!w.shiftSchedule || w.shiftSchedule.length === 0) && (
                  <span className="text-xs text-gray-400">Sin turnos configurados</span>
                )}
              </div>
              {/* Exceptions */}
              {w.exceptions?.filter(e => new Date(e.date) >= new Date()).slice(0, 1).map(e => (
                <div key={e.id} className="text-xs bg-orange-50 text-orange-700 px-2 py-1 rounded mb-2">
                  ⚠️ {e.date}: {e.type === 'no_assign' ? 'No asignar' : 'Día libre'}
                </div>
              ))}
              <div className="flex gap-2 mt-3">
                <button onClick={() => setSelected(w)} className="flex-1 text-xs border border-gray-300 rounded-lg py-1.5 hover:bg-gray-50">
                  Ver detalle
                </button>
                <button onClick={() => toggleActive(w.id, w.active)}
                  className={`flex-1 text-xs rounded-lg py-1.5 ${w.active ? 'border border-red-300 text-red-600 hover:bg-red-50' : 'bg-green-600 text-white hover:bg-green-700'}`}>
                  {w.active ? 'Desactivar' : 'Activar'}
                </button>
              </div>
            </div>
          ))}
          {!loading && washers.length === 0 && (
            <div className="col-span-3 text-center py-12 text-gray-400">
              <p className="text-4xl mb-3">🧹</p>
              <p>No hay lavadores registrados</p>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}

