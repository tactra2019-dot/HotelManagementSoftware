import React from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell
} from 'recharts';

interface RevenueData {
  name: string;
  revenue: number;
}

interface RevenueChartProps {
  data: RevenueData[];
  highestDay: string;
  totalWeek: string;
}

export function RevenueChart({ data, highestDay, totalWeek }: RevenueChartProps) {
  return (
    <div className="bg-surface-container-lowest p-8 shadow-sm">
      <div className="mb-8">
        <span className="text-primary text-[10px] uppercase tracking-widest block mb-1">Weekly Performance</span>
        <h3 className="text-2xl font-serif font-semibold">Revenue (Last 7 Days)</h3>
      </div>
      
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
            <Tooltip 
              cursor={{ fill: '#f0f3ff' }}
              contentStyle={{ 
                backgroundColor: '#ffffff', 
                border: 'none', 
                boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                borderRadius: '4px',
                fontSize: '12px'
              }}
            />
            <Bar dataKey="revenue" radius={[2, 2, 0, 0]}>
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={index === 5 ? '#735c00' : '#d4af37'} />
              ))}
            </Bar>
            <XAxis 
              dataKey="name" 
              axisLine={false} 
              tickLine={false} 
              tick={{ fontSize: 10, fill: '#7f7663' }}
              dy={10}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-8 pt-8 border-t border-outline-variant/20 flex justify-between">
        <div>
          <p className="text-[10px] uppercase tracking-widest text-outline">Highest Day</p>
          <p className="text-xl font-serif font-semibold text-on-surface">{highestDay}</p>
        </div>
        <div className="text-right">
          <p className="text-[10px] uppercase tracking-widest text-outline">Total Week</p>
          <p className="text-xl font-serif font-semibold text-primary">{totalWeek}</p>
        </div>
      </div>
    </div>
  );
}
