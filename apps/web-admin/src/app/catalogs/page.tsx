'use client';

import { useEffect, useState } from 'react';
import { collection, getDocs, onSnapshot } from 'firebase/firestore';
import { db, adminApi } from '@/lib/firebase';
import { AdminLayout } from '@/components/ui/AdminLayout';

type Tab = 'pricing' | 'durations' | 'services' | 'vehicles' | 'timewindows' | 'config';

interface ServiceType { id: string; name: string; code: string; description: string; active: boolean; }
interface SizeCategory { id: string; name: string; displayName: string; active: boolean; }
interface PricingEntry { id: string; serviceTypeId: string; sizeCategoryId: string; priceMXN: number; }
interface DurationEntry { id: string; serviceTypeId: string; sizeCategoryId: string; durationMinutes: number; }
interface AppConfig { bufferMinutes: number; minLeadTimeHours: number; cancellationLeadTimeHours: number; }

export default function CatalogsPage() {
  const [tab, setTab] = useState<Tab>('pricing');
  const [services, setServices] = useState<ServiceType[]>([]);
  const [sizes, setSizes] = useState<SizeCategory[]>([]);
  const [pricing, setPricing] = useState<PricingEntry[]>([]);
  const [durations, setDurations] = useState<DurationEntry[]>([]);
  const [config, setConfig] = useState<AppConfig>({ bufferMinutes: 15, minLeadTimeHours: 3, cancellationLeadTimeHours: 24 });
  const [editPrice, setEditPrice] = useState<{ serviceTypeId: string; sizeCategoryId: string; value: string } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const unsubs = [
      onSnapshot(collection(db, 'serviceTypes'), s => setServices(s.docs.map(d => ({ id: d.id, ...d.data() }) as ServiceType))),
      onSnapshot(collection(db, 'vehicleSizeCategories'), s => setSizes(s.docs.map(d => ({ id: d.id, ...d.data() }) as SizeCategory))),
      onSnapshot(collection(db, 'pricingMatrix'), s => setPricing(s.docs.map(d => ({ id: d.id, ...d.data() }) as PricingEntry))),
      onSnapshot(collection(db, 'durationMatrix'), s => setDurations(s.docs.map(d => ({ id: d.id, ...d.data() }) as DurationEntry))),
    ];
    getDocs(collection(db, 'appConfig')).then(s => s.docs.forEach(d => { if (d.id === 'main') setConfig(d.data() as AppConfig); }));
    return () => unsubs.forEach(u => u());
  }, []);

  const getPrice = (svcId: string, sizeId: string) =>
    pricing.find(p => p.serviceTypeId === svcId && p.sizeCategoryId === sizeId)?.priceMXN;

  const getDuration = (svcId: string, sizeId: string) =>
    durations.find(d => d.serviceTypeId === svcId && d.sizeCategoryId === sizeId)?.durationMinutes;

  const savePrice = async (serviceTypeId: string, sizeCategoryId: string, val: string) => {
    const priceMXN = parseFloat(val);
    if (isNaN(priceMXN) || priceMXN <= 0) return;
    setSaving(true);
    try {
      await adminApi.upsertPricing()({ serviceTypeId, sizeCategoryId, priceMXN });
      setEditPrice(null);
    } catch (err: unknown) { alert(err instanceof Error ? err.message : 'Error'); }
    finally { setSaving(false); }
  };

  const saveDuration = async (serviceTypeId: string, sizeCategoryId: string, val: string) => {
    const durationMinutes = parseInt(val);
    if (isNaN(durationMinutes) || durationMinutes <= 0) return;
    setSaving(true);
    try {
      await adminApi.upsertDuration()({ serviceTypeId, sizeCategoryId, durationMinutes });
    } catch (err: unknown) { alert(err instanceof Error ? err.message : 'Error'); }
    finally { setSaving(false); }
  };

  const saveConfig = async () => {
    setSaving(true);
    try { await adminApi.updateAppConfig()(config); }
    catch (err: unknown) { alert(err instanceof Error ? err.message : 'Error'); }
    finally { setSaving(false); }
  };

  const tabs: { id: Tab; label: string }[] = [
    { id: 'pricing', label: '💰 Precios' },
    { id: 'durations', label: '⏱ Duraciones' },
    { id: 'services', label: '🧹 Servicios' },
    { id: 'timewindows', label: '🕐 Ventanas' },
    { id: 'config', label: '⚙️ Config' },
  ];

  return (
    <AdminLayout>
      <div className="p-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Catálogos</h1>

        {/* Tabs */}
        <div className="flex gap-1 mb-6 bg-gray-100 p-1 rounded-xl w-fit flex-wrap">
          {tabs.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${tab === t.id ? 'bg-white text-blue-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
              {t.label}
            </button>
          ))}
        </div>

        {/* Pricing matrix */}
        {tab === 'pricing' && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-auto">
            <div className="p-4 border-b border-gray-100">
              <p className="text-sm text-gray-500">Haz clic en cualquier celda para editar el precio (MXN).</p>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50">
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Servicio / Vehículo</th>
                  {sizes.map(s => (
                    <th key={s.id} className="px-4 py-3 text-center text-xs font-medium text-gray-500">{s.displayName ?? s.name}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {services.map(svc => (
                  <tr key={svc.id}>
                    <td className="px-4 py-3 font-medium text-gray-900">{svc.name}</td>
                    {sizes.map(size => {
                      const price = getPrice(svc.id, size.id);
                      const isEditing = editPrice?.serviceTypeId === svc.id && editPrice?.sizeCategoryId === size.id;
                      return (
                        <td key={size.id} className="px-2 py-2 text-center">
                          {isEditing ? (
                            <div className="flex gap-1 justify-center">
                              <input
                                type="number" className="w-20 border rounded px-2 py-1 text-sm text-center"
                                value={editPrice.value}
                                onChange={e => setEditPrice({ ...editPrice, value: e.target.value })}
                                autoFocus
                              />
                              <button onClick={() => savePrice(svc.id, size.id, editPrice.value)} disabled={saving}
                                className="text-xs bg-blue-600 text-white px-2 py-1 rounded disabled:opacity-50">✓</button>
                              <button onClick={() => setEditPrice(null)} className="text-xs text-gray-500 px-1">✕</button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setEditPrice({ serviceTypeId: svc.id, sizeCategoryId: size.id, value: String(price ?? '') })}
                              className="hover:bg-blue-50 rounded px-2 py-1 text-sm text-gray-700 w-full"
                            >
                              {price ? `$${price}` : <span className="text-gray-300">—</span>}
                            </button>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Duration matrix */}
        {tab === 'durations' && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-auto">
            <div className="p-4 border-b border-gray-100">
              <p className="text-sm text-gray-500">Duración en minutos por servicio y tipo de vehículo.</p>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50">
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Servicio</th>
                  {sizes.map(s => <th key={s.id} className="px-4 py-3 text-center text-xs font-medium text-gray-500">{s.name}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {services.map(svc => (
                  <tr key={svc.id}>
                    <td className="px-4 py-3 font-medium">{svc.name}</td>
                    {sizes.map(size => {
                      const dur = getDuration(svc.id, size.id);
                      return (
                        <td key={size.id} className="px-4 py-3 text-center">
                          <input
                            type="number" min="5" max="480"
                            defaultValue={dur ?? ''}
                            placeholder="—"
                            className="w-16 border border-gray-200 rounded px-2 py-1 text-sm text-center focus:ring-1 focus:ring-blue-500"
                            onBlur={e => { if (e.target.value) saveDuration(svc.id, size.id, e.target.value); }}
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Services list */}
        {tab === 'services' && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50">
                  {['Código', 'Nombre', 'Descripción', 'Estado'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {services.map(s => (
                  <tr key={s.id}>
                    <td className="px-4 py-3 font-mono text-xs text-gray-500">{s.code}</td>
                    <td className="px-4 py-3 font-medium text-gray-900">{s.name}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{s.description}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${s.active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                        {s.active ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Config */}
        {tab === 'config' && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 max-w-md">
            <h2 className="font-semibold text-gray-900 mb-4">Configuración General</h2>
            <div className="space-y-4">
              {[
                { key: 'bufferMinutes', label: 'Buffer entre trabajos (minutos)', min: 0, max: 120 },
                { key: 'minLeadTimeHours', label: 'Anticipación mínima para reservar (horas)', min: 0, max: 48 },
                { key: 'cancellationLeadTimeHours', label: 'Anticipación para cancelar (horas)', min: 0, max: 168 },
              ].map(field => (
                <div key={field.key}>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{field.label}</label>
                  <input type="number" min={field.min} max={field.max}
                    value={config[field.key as keyof AppConfig]}
                    onChange={e => setConfig(prev => ({ ...prev, [field.key]: parseInt(e.target.value) }))}
                    className="border border-gray-300 rounded-lg px-3 py-2 text-sm w-full"
                  />
                </div>
              ))}
              <button onClick={saveConfig} disabled={saving}
                className="w-full bg-blue-600 text-white rounded-lg py-2.5 text-sm font-semibold disabled:opacity-50 hover:bg-blue-700">
                {saving ? 'Guardando...' : 'Guardar configuración'}
              </button>
            </div>
          </div>
        )}

        {/* Time windows placeholder */}
        {tab === 'timewindows' && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <p className="text-gray-500 text-sm">Gestión de ventanas horarias — disponible en próxima versión.</p>
            <p className="text-gray-400 text-xs mt-2">Predeterminado: Lun-Dom 07:00-19:00, ventanas cada 2 horas.</p>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
