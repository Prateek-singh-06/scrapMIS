'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line
} from 'recharts';
import { 
  TrendingUp, TrendingDown, Package, Users, Factory, Calendar, 
  Search, Filter, ArrowUpRight, ArrowDownRight, RefreshCcw
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { format, startOfMonth, endOfMonth, isWithinInterval, parseISO } from 'date-fns';
import { fetchScrapData, ScrapOrder, DispatchData } from '../lib/scrap-data';
import { cn } from '../lib/utils';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4'];

export default function ScrapDashboard() {
  const [data, setData] = useState<{ orders: ScrapOrder[], dispatches: DispatchData[] }>({ orders: [], dispatches: [] });
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState<string>(format(new Date(), 'yyyy-MM'));
  const [selectedDay, setSelectedDay] = useState<string>('All');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const result = await fetchScrapData();
    setData(result);
    setLoading(false);
  };

  const months = useMemo(() => {
    const uniqueMonths = new Set<string>();
    data.dispatches.forEach(d => {
      const [day, month, year] = d.invDate.split('/');
      if (day && month && year) {
        uniqueMonths.add(`${year}-${month}`);
      }
    });
    return Array.from(uniqueMonths).sort().reverse();
  }, [data.dispatches]);

  const filteredDispatches = useMemo(() => {
    return data.dispatches.filter(d => {
      const [day, month, year] = d.invDate.split('/');
      const mMatch = `${year}-${month}` === selectedMonth;
      const dMatch = selectedDay === 'All' || parseInt(day).toString() === selectedDay;
      return mMatch && dMatch;
    });
  }, [data.dispatches, selectedMonth, selectedDay]);

  const stats = useMemo(() => {
    const totalDispatch = filteredDispatches.reduce((acc, d) => acc + d.qtyMt, 0);
    const totalRevenue = filteredDispatches.reduce((acc, d) => acc + d.basicValue, 0);
    const balanceQty = data.orders.reduce((acc, o) => acc + o.balanceMt, 0);
    
    const mtdDispatch = data.dispatches
      .filter(d => {
        const [day, month, year] = d.invDate.split('/');
        return `${year}-${month}` === selectedMonth;
      })
      .reduce((acc, d) => acc + d.qtyMt, 0);

    return { totalDispatch, totalRevenue, balanceQty, mtdDispatch };
  }, [filteredDispatches, data.orders, data.dispatches, selectedMonth]);

  const plantData = useMemo(() => {
    const grouped = filteredDispatches.reduce((acc: Record<string, number>, d) => {
      acc[d.plant] = (acc[d.plant] || 0) + d.qtyMt;
      return acc;
    }, {});
    return Object.entries(grouped).map(([name, value]) => ({ name, value }));
  }, [filteredDispatches]);

  const materialData = useMemo(() => {
    const grouped = filteredDispatches.reduce((acc: Record<string, number>, d) => {
      acc[d.itemDescription] = (acc[d.itemDescription] || 0) + d.qtyMt;
      return acc;
    }, {});
    return Object.entries(grouped)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [filteredDispatches]);

  const customerData = useMemo(() => {
    const grouped = filteredDispatches.reduce((acc: Record<string, number>, d) => {
      acc[d.party] = (acc[d.party] || 0) + d.qtyMt;
      return acc;
    }, {});
    return Object.entries(grouped)
      .map(([party, qty]) => ({ party, qty }))
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 10);
  }, [filteredDispatches]);

  const dailyTrend = useMemo(() => {
    const grouped = filteredDispatches.reduce((acc: Record<string, number>, d) => {
      const day = d.invDate.split('/')[0];
      acc[day] = (acc[day] || 0) + d.qtyMt;
      return acc;
    }, {});
    return Object.entries(grouped)
      .map(([day, qty]) => ({ day: `${day}`, qty }))
      .sort((a, b) => parseInt(a.day) - parseInt(b.day));
  }, [filteredDispatches]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-zinc-950 text-white">
        <RefreshCcw className="w-8 h-8 animate-spin text-blue-500 mb-4" />
        <p className="text-sm font-medium animate-pulse text-zinc-400">Loading Scrap Data...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 p-4 lg:p-6 font-sans">
      {/* Compact Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4 border-b border-zinc-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="bg-blue-600 p-2 rounded-lg">
            <Package className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">Scrap MIS</h1>
            <p className="text-xs text-zinc-500">Live Dashboard</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-0.5 flex items-center">
            <select 
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="bg-transparent border-none outline-none px-3 py-1.5 text-xs font-medium focus:ring-0"
            >
              {months.map(m => (
                <option key={m} value={m} className="bg-zinc-900">{format(new Date(m + '-01'), 'MMM yyyy')}</option>
              ))}
            </select>
          </div>

          <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-0.5 flex items-center">
            <select 
              value={selectedDay}
              onChange={(e) => setSelectedDay(e.target.value)}
              className="bg-transparent border-none outline-none px-3 py-1.5 text-xs font-medium focus:ring-0"
            >
              <option value="All" className="bg-zinc-900">All Days</option>
              {Array.from({ length: 31 }, (_, i) => i + 1).map(d => (
                <option key={d} value={d.toString()} className="bg-zinc-900">Day {d}</option>
              ))}
            </select>
          </div>

          <button 
            onClick={loadData}
            className="bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-300 transition-colors px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-2"
          >
            <RefreshCcw className="w-3 h-3" />
            Refresh
          </button>
        </div>
      </div>

      {/* Denser KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <KPICard 
          title="Total Dispatch" 
          value={`${stats.totalDispatch.toFixed(1)}`}
          unit="MT"
          icon={<TrendingUp className="text-emerald-500 w-3.5 h-3.5" />}
        />
        <KPICard 
          title="MTD Dispatch" 
          value={`${stats.mtdDispatch.toFixed(1)}`}
          unit="MT"
          icon={<Package className="text-blue-500 w-3.5 h-3.5" />}
        />
        <KPICard 
          title="Balance Qty" 
          value={`${stats.balanceQty.toFixed(1)}`}
          unit="MT"
          icon={<TrendingDown className="text-amber-500 w-3.5 h-3.5" />}
        />
        <KPICard 
          title="Total Value" 
          value={`${(stats.totalRevenue / 100000).toFixed(1)}`}
          unit="Lacs"
          icon={<ArrowUpRight className="text-violet-500 w-3.5 h-3.5" />}
        />
      </div>

      {/* Compact Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <ChartContainer title="Daily Trend (MT)" className="lg:col-span-2">
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={dailyTrend} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
              <XAxis dataKey="day" stroke="#52525b" fontSize={10} tickLine={false} axisLine={false} />
              <YAxis stroke="#52525b" fontSize={10} tickLine={false} axisLine={false} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#18181b', border: '1px solid #3f3f46', borderRadius: '6px', fontSize: '11px' }}
                itemStyle={{ color: '#3b82f6', padding: 0 }}
              />
              <Line type="monotone" dataKey="qty" stroke="#3b82f6" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartContainer>

        <ChartContainer title="Plant Distribution">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={plantData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
              <XAxis dataKey="name" stroke="#52525b" fontSize={10} tickLine={false} axisLine={false} />
              <YAxis stroke="#52525b" fontSize={10} tickLine={false} axisLine={false} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#18181b', border: '1px solid #3f3f46', borderRadius: '6px', fontSize: '11px' }}
                cursor={{ fill: '#27272a' }}
              />
              <Bar dataKey="value" fill="#3b82f6" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartContainer>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        {/* Customer Table */}
        <ChartContainer title="Top Customers">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-zinc-500 border-b border-zinc-800">
                  <th className="pb-2 font-medium">Customer</th>
                  <th className="pb-2 font-medium text-right">Qty (MT)</th>
                  <th className="pb-2 font-medium text-right">Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/50">
                {customerData.map((item, idx) => (
                  <tr key={idx} className="hover:bg-zinc-900/50">
                    <td className="py-2.5 font-medium truncate max-w-[150px]">{item.party}</td>
                    <td className="py-2.5 text-right font-mono">{item.qty.toFixed(1)}</td>
                    <td className="py-2.5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <div className="w-16 h-1 bg-zinc-800 rounded-full overflow-hidden">
                          <div className="h-full bg-blue-500" style={{ width: `${((item.qty / stats.totalDispatch) * 100) || 0}%` }} />
                        </div>
                        <span className="text-[10px] text-zinc-500 w-8">
                          {((item.qty / stats.totalDispatch) * 100).toFixed(0)}%
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ChartContainer>

        {/* Material Distribution */}
        <ChartContainer title="Material Mix">
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie
                data={materialData}
                innerRadius={45}
                outerRadius={65}
                paddingAngle={2}
                dataKey="value"
              >
                {materialData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip 
                contentStyle={{ backgroundColor: '#18181b', border: '1px solid #3f3f46', borderRadius: '6px', fontSize: '11px' }}
              />
              <Legend iconSize={8} wrapperStyle={{ fontSize: '10px', paddingTop: '10px' }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartContainer>
      </div>

      {/* Denser Logs Table */}
      <ChartContainer title="Recent Dispatches">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[11px]">
            <thead>
              <tr className="text-zinc-500 border-b border-zinc-800">
                <th className="pb-2 font-medium">Date</th>
                <th className="pb-2 font-medium">Customer</th>
                <th className="pb-2 font-medium">Item</th>
                <th className="pb-2 font-medium">Plant</th>
                <th className="pb-2 font-medium text-right">Qty</th>
                <th className="pb-2 font-medium text-right">Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/50">
              {filteredDispatches.slice(0, 10).map((item, idx) => (
                <tr key={idx} className="hover:bg-zinc-900/50">
                  <td className="py-2 text-zinc-500 font-mono">{item.invDate}</td>
                  <td className="py-2 font-medium truncate max-w-[180px]">{item.party}</td>
                  <td className="py-2 text-zinc-400 truncate max-w-[150px]">{item.itemDescription}</td>
                  <td className="py-2 text-zinc-400">{item.plant}</td>
                  <td className="py-2 text-right font-mono text-blue-400">{item.qtyMt.toFixed(1)}</td>
                  <td className="py-2 text-right font-mono text-zinc-300">₹{item.basicValue.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ChartContainer>
    </div>
  );
}

function KPICard({ title, value, unit, icon }: { title: string, value: string, unit: string, icon: React.ReactNode }) {
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 px-4 flex flex-col justify-between">
      <div className="flex items-center justify-between mb-1">
        <span className="text-zinc-500 text-[10px] uppercase tracking-wider font-bold">{title}</span>
        {icon}
      </div>
      <div className="flex items-baseline gap-1">
        <span className="text-xl font-bold">{value}</span>
        <span className="text-[10px] text-zinc-500 font-medium">{unit}</span>
      </div>
    </div>
  );
}

function ChartContainer({ title, children, className }: { title: string, children: React.ReactNode, className?: string }) {
  return (
    <div className={cn("bg-zinc-900 border border-zinc-800 rounded-xl p-4 flex flex-col", className)}>
      <h3 className="text-xs font-bold mb-4 text-zinc-400 uppercase tracking-widest">{title}</h3>
      <div className="flex-1 min-h-0">
        {children}
      </div>
    </div>
  );
}
