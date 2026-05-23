import React, { useEffect, useState } from 'react';
import {
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import {
  TrendingUp,
  Users,
  Wallet,
  Activity,
  CreditCard,
  Banknote,
  ArrowRightLeft,
} from 'lucide-react';
import { useI18n } from '../contexts/I18nContext';
import { useSettings } from '../contexts/SettingsContext';
import { API_SOCKET_URL, analyticsService, dashboardService, invoiceService, serviceRequestService } from '../services/api';
import { formatCurrency } from '../utils/currency';
import { RevenueThisWeekChart } from './RevenueThisWeekChart';
import { io } from 'socket.io-client';

const extractApiData = (payload: any) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
};

const statusColors: Record<string, string> = {
  AVAILABLE: '#10b981',
  RESERVED: '#3b82f6',
  OCCUPIED: '#ba1a1a',
  CLEANING: '#f59e0b',
  MAINTENANCE: '#64748b',
};

const paymentIcon = (method?: string) => {
  const normalized = String(method || '').toUpperCase();
  if (normalized.includes('CASH')) return Banknote;
  if (normalized.includes('TRANSFER') || normalized.includes('ONLINE')) return ArrowRightLeft;
  return CreditCard;
};

export function AnalyticsDashboard() {
  const { t } = useI18n();
  const { baseCurrency } = useSettings();
  const [stats, setStats] = useState<any>({});
  const [summary, setSummary] = useState<any>({});
  const [invoices, setInvoices] = useState<any[]>([]);
  const [revenueData, setRevenueData] = useState<any[]>([]);
  const [roomStatusData, setRoomStatusData] = useState<any[]>([]);
  const [serviceCount, setServiceCount] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let isMounted = true;

    const loadAnalytics = async () => {
      try {
        setErrorMsg('');
        const [statsPayload, summaryPayload, invoicesPayload, roomsPayload, servicesPayload, revenuePayload] = await Promise.all([
          dashboardService.getStats() as any,
          invoiceService.getSummary() as any,
          invoiceService.getInvoices() as any,
          dashboardService.getRoomOverview() as any,
          serviceRequestService.getRequests() as any,
          analyticsService.getRevenueThisWeek() as any,
        ]);

        if (!isMounted) return;

        const roomRows = extractApiData(roomsPayload);
        const serviceRows = extractApiData(servicesPayload);

        setStats(statsPayload?.data || statsPayload || {});
        setSummary(summaryPayload?.data || {});
        setInvoices(extractApiData(invoicesPayload));
        setRevenueData(extractApiData(revenuePayload));
        setRoomStatusData(roomRows.map((row: any) => ({
          name: String(row.status || row.Status || '').replace(/_/g, ' '),
          value: Number(row.count || row._count?.Status || 0),
          color: statusColors[String(row.status || row.Status || '').toUpperCase()] || '#94a3b8',
        })));
        setServiceCount(serviceRows.filter((item: any) => String(item.Status || '').toUpperCase() !== 'COMPLETED').length);
      } catch (error: any) {
        console.error('Could not load analytics', error);
        if (isMounted) {
          setErrorMsg(error.message || error.error || 'Could not load analytics from the database.');
        }
      }
    };

    loadAnalytics();

    const socket = io(API_SOCKET_URL);
    socket.on('bookingChanged', loadAnalytics);

    return () => {
      isMounted = false;
      socket.disconnect();
    };
  }, []);

  const totalRooms = stats.totalRooms || roomStatusData.reduce((total, row) => total + Number(row.value || 0), 0);
  const occupancyRate = totalRooms ? Math.round(((stats.totalOccupiedRooms || 0) / totalRooms) * 1000) / 10 : 0;
  const recentInvoices = invoices.slice(0, 5);

  return (
    <div className="space-y-8">
      <div>
        <span className="text-primary text-xs uppercase tracking-widest block mb-2">{t('performanceMetrics')}</span>
        <h2 className="text-4xl font-serif font-bold text-on-surface">{t('analytics')}</h2>
      </div>

      {errorMsg && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-5 py-3 rounded-xl text-sm font-bold">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-surface-container-lowest p-6 shadow-sm border border-outline-variant/10">
          <div className="flex justify-between items-start mb-4">
            <div className="p-2 bg-primary/10 rounded-sm text-primary">
              <TrendingUp size={20} />
            </div>
            <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-tighter">{t('db')}</span>
          </div>
          <p className="text-3xl font-serif font-bold text-on-surface">{formatCurrency(Number(summary.todayRevenue || 0), baseCurrency)}</p>
          <p className="text-xs uppercase tracking-widest text-outline mt-1">{t('totalRevenueToday')}</p>
        </div>

        <div className="bg-surface-container-lowest p-6 shadow-sm border border-outline-variant/10">
          <div className="flex justify-between items-start mb-4">
            <div className="p-2 bg-primary/10 rounded-sm text-primary">
              <Users size={20} />
            </div>
            <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-tighter">{t('live')}</span>
          </div>
          <p className="text-3xl font-serif font-bold text-on-surface">{occupancyRate}%</p>
          <p className="text-xs uppercase tracking-widest text-outline mt-1">{t('avgOccupancyRate')}</p>
        </div>

        <div className="bg-surface-container-lowest p-6 shadow-sm border border-outline-variant/10">
          <div className="flex justify-between items-start mb-4">
            <div className="p-2 bg-primary/10 rounded-sm text-primary">
              <Wallet size={20} />
            </div>
            <span className="text-[10px] font-bold text-outline uppercase tracking-tighter">{t('paid')}</span>
          </div>
          <p className="text-3xl font-serif font-bold text-on-surface">{formatCurrency(Number(summary.paidRevenue || 0), baseCurrency)}</p>
          <p className="text-xs uppercase tracking-widest text-outline mt-1">{t('totalNetCollected')}</p>
        </div>

        <div className="bg-surface-container-lowest p-6 shadow-sm border border-outline-variant/10">
          <div className="flex justify-between items-start mb-4">
            <div className="p-2 bg-primary/10 rounded-sm text-primary">
              <Activity size={20} />
            </div>
            <span className="text-[10px] font-bold text-primary uppercase tracking-tighter">{t('active')}</span>
          </div>
          <p className="text-3xl font-serif font-bold text-on-surface">{serviceCount}</p>
          <p className="text-xs uppercase tracking-widest text-outline mt-1">{t('totalActiveServices')}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-10 gap-8">
        <div className="lg:col-span-6 bg-surface-container-lowest p-8 shadow-sm border border-outline-variant/10">
          <h3 className="text-xl font-serif font-bold mb-8">{t('revenueThisWeek')}</h3>
          <RevenueThisWeekChart data={revenueData} variant="navy" />
        </div>

        <div className="lg:col-span-4 bg-surface-container-lowest p-8 shadow-sm border border-outline-variant/10">
          <h3 className="text-xl font-serif font-bold mb-8">{t('roomStatusRatio')}</h3>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={roomStatusData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={5} dataKey="value">
                  {roomStatusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend verticalAlign="bottom" align="center" iconType="circle" wrapperStyle={{ paddingTop: '20px', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '1px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="bg-surface-container-lowest shadow-sm border border-outline-variant/10 overflow-hidden">
        <div className="p-6 border-b border-outline-variant/20 flex justify-between items-center">
          <h3 className="text-xl font-serif font-bold">{t('recentInvoices')}</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-low/30">
                <th className="px-8 py-4 text-[10px] uppercase tracking-widest text-outline font-bold">{t('invoiceId')}</th>
                <th className="px-8 py-4 text-[10px] uppercase tracking-widest text-outline font-bold">{t('paymentMethod')}</th>
                <th className="px-8 py-4 text-[10px] uppercase tracking-widest text-outline font-bold">{t('paymentDate')}</th>
                <th className="px-8 py-4 text-[10px] uppercase tracking-widest text-outline font-bold text-right">{t('netAmount')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/10">
              {recentInvoices.map((invoice) => {
                const Icon = paymentIcon(invoice.PaymentMethod);
                return (
                  <tr key={invoice.LogID} className="hover:bg-surface-container-low/30 transition-colors">
                    <td className="px-8 py-5 text-sm font-mono text-outline">INV-{invoice.LogID}</td>
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-3">
                        <div className="p-1.5 bg-surface-container-low rounded-sm text-primary">
                          <Icon size={16} />
                        </div>
                        <span className="text-sm font-medium text-on-surface">{invoice.PaymentMethod || invoice.Status}</span>
                      </div>
                    </td>
                    <td className="px-8 py-5 text-sm text-outline">{invoice.PaidAt ? new Date(invoice.PaidAt).toLocaleDateString() : new Date(invoice.Date).toLocaleDateString()}</td>
                    <td className="px-8 py-5 text-right">
                      <span className="text-sm font-bold text-on-surface">{formatCurrency(Number(invoice.Amount || 0), baseCurrency)}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
