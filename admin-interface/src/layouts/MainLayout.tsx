import { useState } from 'react';
import { Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  HomeIcon,
  ShoppingBagIcon,
  UsersIcon,
  CubeIcon,
  CreditCardIcon,
  DocumentTextIcon,
  ArrowRightOnRectangleIcon,
  Bars3Icon,
  XMarkIcon,
} from '@heroicons/react/24/outline';

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: HomeIcon },
  { name: 'Ventes', href: '/sales', icon: ShoppingBagIcon },
  { name: 'Clients', href: '/customers', icon: UsersIcon },
  { name: 'Produits', href: '/products', icon: CubeIcon },
  { name: 'Commandes', href: '/purchase-orders', icon: DocumentTextIcon },
  { name: 'Paiements', href: '/payments', icon: CreditCardIcon },
];

export default function MainLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('storeId');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const userStr = localStorage.getItem('user');
  const user = userStr ? JSON.parse(userStr) : { firstName: 'Admin', lastName: '' };

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Sidebar mobile */}
      <div className={`fixed inset-0 z-50 lg:hidden ${sidebarOpen ? 'block' : 'hidden'}`}>
        <div className="fixed inset-0 bg-gray-900/50" onClick={() => setSidebarOpen(false)} />
        <div className="fixed inset-y-0 left-0 w-64 bg-white shadow-lg">
          <div className="flex h-14 items-center justify-between px-4 border-b">
            <h1 className="text-lg font-bold text-blue-600">ERP Opticien</h1>
            <button onClick={() => setSidebarOpen(false)}>
              <XMarkIcon className="h-5 w-5" />
            </button>
          </div>
          <nav className="mt-2 px-2">
            {navigation.map((item) => (
              <Link
                key={item.name}
                to={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center px-3 py-2 rounded-md text-sm ${
                  location.pathname === item.href
                    ? 'bg-blue-50 text-blue-600'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <item.icon className="h-4 w-4 mr-3" />
                {item.name}
              </Link>
            ))}
          </nav>
          <div className="absolute bottom-0 left-0 right-0 border-t p-3">
            <div className="flex items-center mb-2">
              <div className="w-7 h-7 bg-blue-500 rounded-full flex items-center justify-center text-white text-xs">
                {user.firstName?.charAt(0)}{user.lastName?.charAt(0)}
              </div>
              <div className="ml-2">
                <p className="text-xs font-medium">{user.firstName} {user.lastName}</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center w-full px-3 py-1.5 text-red-600 hover:bg-red-50 rounded-md text-sm"
            >
              <ArrowRightOnRectangleIcon className="h-4 w-4 mr-3" />
              Déconnexion
            </button>
          </div>
        </div>
      </div>

      {/* Sidebar desktop */}
      <div className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-56 lg:flex-col">
        <div className="flex flex-col flex-1 bg-white shadow-lg">
          <div className="flex h-14 items-center justify-center border-b">
            <h1 className="text-lg font-bold text-blue-600">ERP Opticien</h1>
          </div>
          <nav className="flex-1 px-2 py-3 space-y-0.5">
            {navigation.map((item) => (
              <Link
                key={item.name}
                to={item.href}
                className={`flex items-center px-3 py-2 rounded-md text-sm ${
                  location.pathname === item.href
                    ? 'bg-blue-50 text-blue-600'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <item.icon className="h-4 w-4 mr-3" />
                {item.name}
              </Link>
            ))}
          </nav>
          <div className="border-t p-3">
            <div className="flex items-center mb-2">
              <div className="w-7 h-7 bg-blue-500 rounded-full flex items-center justify-center text-white text-xs">
                {user.firstName?.charAt(0)}{user.lastName?.charAt(0)}
              </div>
              <div className="ml-2">
                <p className="text-xs font-medium">{user.firstName} {user.lastName}</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center w-full px-3 py-1.5 text-red-600 hover:bg-red-50 rounded-md text-sm"
            >
              <ArrowRightOnRectangleIcon className="h-4 w-4 mr-3" />
              Déconnexion
            </button>
          </div>
        </div>
      </div>

      {/* Contenu principal */}
      <div className="lg:pl-56">
        {/* Header mobile */}
        <div className="sticky top-0 z-40 bg-white shadow-sm lg:hidden">
          <div className="flex h-14 items-center px-4">
            <button onClick={() => setSidebarOpen(true)}>
              <Bars3Icon className="h-5 w-5" />
            </button>
            <h1 className="ml-3 text-base font-semibold">ERP Opticien</h1>
          </div>
        </div>

        {/* Contenu */}
        <main className="p-4">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
