'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAdminAuthStore } from '@/lib/authStore';

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: '📊' },
  { href: '/reservations', label: 'Reservaciones', icon: '📋' },
  { href: '/washers', label: 'Lavadores', icon: '🧹' },
  { href: '/customers', label: 'Clientes', icon: '👥' },
  { href: '/catalogs', label: 'Catálogos', icon: '⚙️' },
  { href: '/reports', label: 'Reportes', icon: '📈' },
  { href: '/audit', label: 'Auditoría', icon: '🔍' },
];

export function Sidebar() {
  const pathname = usePathname();
  const { user, signOut } = useAdminAuthStore();

  return (
    <aside className="w-64 min-h-screen bg-gray-900 text-white flex flex-col">
      {/* Logo */}
      <div className="p-6 border-b border-gray-700">
        <h1 className="text-xl font-bold text-white">🚗 SCW Admin</h1>
        <p className="text-xs text-gray-400 mt-1">Car Wash a Domicilio</p>
      </div>

      {/* User info */}
      <div className="px-4 py-3 border-b border-gray-700">
        <p className="text-sm font-medium text-white">{user?.name}</p>
        <p className="text-xs text-gray-400">{user?.role === 'super_admin' ? 'Super Admin' : 'Dispatcher'}</p>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4">
        {navItems.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-4 py-3 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-brand-600 text-white'
                  : 'text-gray-300 hover:bg-gray-800 hover:text-white'
              }`}
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Sign out */}
      <div className="p-4 border-t border-gray-700">
        <button
          onClick={signOut}
          className="w-full text-left text-sm text-gray-400 hover:text-white transition-colors px-2 py-2"
        >
          🚪 Cerrar sesión
        </button>
      </div>
    </aside>
  );
}
