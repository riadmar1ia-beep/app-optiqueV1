import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { sales } from '../services/api';
import { 
  CurrencyDollarIcon, 
  PresentationChartLineIcon, 
  ShoppingCartIcon, 
  ExclamationTriangleIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon
} from '@heroicons/react/24/outline';

export default function Dashboard() {
  const [period, setPeriod] = useState('week');
  const { data: stats, isLoading } = useQuery({
    queryKey: ['dashboard-stats', period],
    queryFn: () => sales.getStats(period),
  });

  // Fallback: supporte `response.data.data` (wrapper API) ou `response.data` (axios direct)
  const statsData = stats?.data?.data ?? stats?.data;

  const cards = [
    { 
      title: 'Chiffre d\'affaires', 
      value: `${(statsData?.revenue || 0).toLocaleString()} MAD`, 
      icon: CurrencyDollarIcon, 
      gradient: 'from-emerald-500 to-teal-600',
      change: '+12%',
      trend: 'up'
    },
    { 
      title: 'TVA collectée', 
      value: `${(statsData?.vat || 0).toLocaleString()} MAD`, 
      icon: PresentationChartLineIcon, 
      gradient: 'from-blue-500 to-indigo-600',
      change: '+8%',
      trend: 'up'
    },
    { 
      title: 'Ventes', 
      value: statsData?.salesByVendor?.length || 0, 
      icon: ShoppingCartIcon, 
      gradient: 'from-purple-500 to-pink-600',
      change: '+5%',
      trend: 'up'
    },
    { 
      title: 'Alertes stock', 
      value: statsData?.lowStockProducts?.length || 0, 
      icon: ExclamationTriangleIcon, 
      gradient: 'from-orange-500 to-red-600',
      change: '-2%',
      trend: 'down'
    },
  ];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Chargement du tableau de bord...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Tableau de bord</h1>
          <p className="text-gray-500 mt-1">Bienvenue sur votre espace de gestion</p>
        </div>
        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
          className="px-4 py-2 border border-gray-200 rounded-lg bg-white shadow-sm focus:ring-2 focus:ring-blue-500"
        >
          <option value="day">Aujourd'hui</option>
          <option value="week">Cette semaine</option>
          <option value="month">Ce mois</option>
          <option value="year">Cette année</option>
        </select>
      </div>

      {/* Cartes KPI */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {cards.map((card, index) => {
          const Icon = card.icon;
          return (
            <div
              key={index}
              className="bg-white rounded-2xl shadow-sm hover:shadow-md transition-shadow p-6 border border-gray-100"
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`w-12 h-12 bg-gradient-to-r ${card.gradient} rounded-xl flex items-center justify-center shadow-lg`}>
                  <Icon className="h-6 w-6 text-white" />
                </div>
              <div className={`flex items-center text-sm ${card.trend === 'up' ? 'text-green-600' : 'text-red-600'}`}>
                {card.trend === 'up' ? (
                  <ArrowTrendingUpIcon className="h-4 w-4 mr-1" />
                ) : (
                  <ArrowTrendingDownIcon className="h-4 w-4 mr-1" />
                )}
                {card.change}
              </div>
            </div>
            <p className="text-gray-500 text-sm">{card.title}</p>
            <p className="text-2xl font-bold text-gray-800 mt-1">{card.value}</p>
          </div>
        )}
        )}
      </div>

      {/* Alertes stock */}
      {statsData?.lowStockProducts?.length > 0 && (
        <div className="bg-white rounded-2xl shadow-sm p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-orange-100 rounded-xl flex items-center justify-center">
              <ExclamationTriangleIcon className="h-5 w-5 text-orange-600" />
            </div>
            <h2 className="text-lg font-semibold text-gray-800">Alertes stock faible</h2>
          </div>
          <div className="space-y-2">
            {statsData.lowStockProducts.map((product: any) => (
              <div
                key={product.id}
                className="flex justify-between items-center p-3 bg-orange-50 rounded-xl border border-orange-100"
              >
                <span className="font-medium text-gray-700">{product.name}</span>
                <div className="flex items-center gap-3">
                  <span className="text-sm text-gray-500">Stock actuel:</span>
                  <span className="text-orange-600 font-bold">{product.quantity} unités</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Messages de bienvenue */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl shadow-lg p-6 text-white">
        <h3 className="text-xl font-bold mb-2">Bienvenue sur votre ERP Opticien</h3>
        <p className="text-blue-100">
          Gérez vos produits, clients, ventes et commandes fournisseurs depuis un seul endroit.
        </p>
      </div>
    </div>
  );
}
