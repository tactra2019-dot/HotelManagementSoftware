import React from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell,
  Legend
} from 'recharts';
import { 
  TrendingUp, 
  Users, 
  Wallet, 
  Activity,
  CreditCard,
  Banknote,
  ArrowRightLeft
} from 'lucide-react';
import { cn } from '@/lib/utils';

const revenueData = [
  { day: 'Mon', revenue: 4500 },
  { day: 'Tue', revenue: 5200 },
  { day: 'Wed', revenue: 4800 },
  { day: 'Thu', revenue: 6100 },
  { day: 'Fri', revenue: 5900 },
  { day: 'Sat', revenue: 7500 },
  { day: 'Sun', revenue: 6800 },
];

const roomStatusData = [
  { name: 'Available', value: 42, color: '#10b981' }, // emerald-500
  { name: 'Occupied', value: 18, color: '#ba1a1a' },  // error/red
  { name: 'Cleaning', value: 5, color: '#f59e0b' },   // amber-500
];

const recentInvoices = [
  { id: 'INV-8821', method: 'Credit Card', date: 'Apr 04, 2026', amount: 1250, icon: CreditCard },
  { id: 'INV-8822', method: 'Cash', date: 'Apr 04, 2026', amount: 450, icon: Banknote },
  { id: 'INV-8823', method: 'Transfer', date: 'Apr 03, 2026', amount: 3200, icon: ArrowRightLeft },
  { id: 'INV-8824', method: 'Credit Card', date: 'Apr 03, 2026', amount: 850, icon: CreditCard },
  { id: 'INV-8825', method: 'Transfer', date: 'Apr 02, 2026', amount: 1500, icon: ArrowRightLeft },
];

export function AnalyticsDashboard() {
  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <span className="text-primary text-xs uppercase tracking-widest block mb-2">Performance Metrics</span>
        <h2 className="text-4xl font-serif font-bold text-on-surface">Analytics & Reports</h2>
      </div>

      {/* KPI Widgets */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-surface-container-lowest p-6 shadow-sm border border-outline-variant/10">
          <div className="flex justify-between items-start mb-4">
            <div className="p-2 bg-primary/10 rounded-sm text-primary">
              <TrendingUp size={20} />
            </div>
            <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-tighter">+14.2%</span>
          </div>
          <p className="text-3xl font-serif font-bold text-on-surface">$8,420</p>
          <p className="text-xs uppercase tracking-widest text-outline mt-1">Total Revenue Today</p>
        </div>

        <div className="bg-surface-container-lowest p-6 shadow-sm border border-outline-variant/10">
          <div className="flex justify-between items-start mb-4">
            <div className="p-2 bg-primary/10 rounded-sm text-primary">
              <Users size={20} />
            </div>
            <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-tighter">+5.4%</span>
          </div>
          <p className="text-3xl font-serif font-bold text-on-surface">78.5%</p>
          <p className="text-xs uppercase tracking-widest text-outline mt-1">Avg. Occupancy Rate</p>
        </div>

        <div className="bg-surface-container-lowest p-6 shadow-sm border border-outline-variant/10">
          <div className="flex justify-between items-start mb-4">
            <div className="p-2 bg-primary/10 rounded-sm text-primary">
              <Wallet size={20} />
            </div>
            <span className="text-[10px] font-bold text-outline uppercase tracking-tighter">MTD</span>
          </div>
          <p className="text-3xl font-serif font-bold text-on-surface">$142,500</p>
          <p className="text-xs uppercase tracking-widest text-outline mt-1">Total Net Collected</p>
        </div>

        <div className="bg-surface-container-lowest p-6 shadow-sm border border-outline-variant/10">
          <div className="flex justify-between items-start mb-4">
            <div className="p-2 bg-primary/10 rounded-sm text-primary">
              <Activity size={20} />
            </div>
            <span className="text-[10px] font-bold text-primary uppercase tracking-tighter">Active</span>
          </div>
          <p className="text-3xl font-serif font-bold text-on-surface">24</p>
          <p className="text-xs uppercase tracking-widest text-outline mt-1">Total Active Services</p>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-10 gap-8">
        {/* Revenue Bar Chart */}
        <div className="lg:col-span-6 bg-surface-container-lowest p-8 shadow-sm border border-outline-variant/10">
          <h3 className="text-xl font-serif font-bold mb-8">Revenue (Last 7 Days)</h3>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenueData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f3ff" />
                <XAxis 
                  dataKey="day" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 12, fill: '#7f7663' }} 
                  dy={10}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 12, fill: '#7f7663' }}
                />
                <Tooltip 
                  cursor={{ fill: '#f0f3ff' }}
                  contentStyle={{ 
                    backgroundColor: '#1e293b', 
                    border: 'none', 
                    borderRadius: '4px',
                    color: '#ca8a04',
                    fontSize: '12px',
                    fontWeight: 'bold'
                  }}
                  itemStyle={{ color: '#ca8a04' }}
                />
                <Bar dataKey="revenue" fill="#1e293b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Room Status Donut Chart */}
        <div className="lg:col-span-4 bg-surface-container-lowest p-8 shadow-sm border border-outline-variant/10">
          <h3 className="text-xl font-serif font-bold mb-8">Room Status Ratio</h3>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={roomStatusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {roomStatusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#ffffff', 
                    border: '1px solid #d0c5af', 
                    borderRadius: '4px',
                    fontSize: '12px'
                  }}
                />
                <Legend 
                  verticalAlign="bottom" 
                  align="center"
                  iconType="circle"
                  wrapperStyle={{ paddingTop: '20px', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '1px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Invoices Section */}
      <div className="bg-surface-container-lowest shadow-sm border border-outline-variant/10 overflow-hidden">
        <div className="p-6 border-b border-outline-variant/20 flex justify-between items-center">
          <h3 className="text-xl font-serif font-bold">Recent Invoices</h3>
          <button className="text-primary text-[10px] uppercase tracking-widest font-bold hover:underline">View All Reports</button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-low/30">
                <th className="px-8 py-4 text-[10px] uppercase tracking-widest text-outline font-bold">Invoice ID</th>
                <th className="px-8 py-4 text-[10px] uppercase tracking-widest text-outline font-bold">Payment Method</th>
                <th className="px-8 py-4 text-[10px] uppercase tracking-widest text-outline font-bold">Payment Date</th>
                <th className="px-8 py-4 text-[10px] uppercase tracking-widest text-outline font-bold text-right">Net Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/10">
              {recentInvoices.map((invoice) => (
                <tr key={invoice.id} className="hover:bg-surface-container-low/30 transition-colors">
                  <td className="px-8 py-5 text-sm font-mono text-outline">{invoice.id}</td>
                  <td className="px-8 py-5">
                    <div className="flex items-center gap-3">
                      <div className="p-1.5 bg-surface-container-low rounded-sm text-primary">
                        <invoice.icon size={16} />
                      </div>
                      <span className="text-sm font-medium text-on-surface">{invoice.method}</span>
                    </div>
                  </td>
                  <td className="px-8 py-5 text-sm text-outline">{invoice.date}</td>
                  <td className="px-8 py-5 text-right">
                    <span className="text-sm font-bold text-on-surface">${invoice.amount.toLocaleString()}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
