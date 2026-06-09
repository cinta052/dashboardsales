import { useMemo } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  PieChart,
  Pie,
  Legend,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar
} from "recharts";
import { SalesRecord } from "../types";
import { BarChart3, TrendingUp, Compass, Landmark, Users } from "lucide-react";

interface Props {
  records: SalesRecord[];
}

// Rupiah Formatter
const formatRupiah = (val: number) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(val);
};

// Compact number formatter for chart axes
const formatCompactRupiah = (val: number) => {
  if (val >= 1000000000) {
    return `Rp ${(val / 1000000000).toFixed(1)}M`;
  }
  if (val >= 1000000) {
    return `Rp ${(val / 1000000).toFixed(1)}Jt`;
  }
  if (val >= 1000) {
    return `Rp ${(val / 1000).toFixed(0)}Rb`;
  }
  return `Rp ${val}`;
};

// Colors palette matching professional design
const COLORS_PALETTE = {
  indigo: "#6366f1",
  teal: "#0f766e",
  cyan: "#06b6d4",
  rose: "#f43f5e",
  amber: "#f59e0b",
  emerald: "#10b981",
  slate: "#64748b"
};

const CHART_COLORS = [
  COLORS_PALETTE.indigo,
  COLORS_PALETTE.teal,
  COLORS_PALETTE.amber,
  COLORS_PALETTE.rose,
  COLORS_PALETTE.cyan,
  COLORS_PALETTE.emerald,
  COLORS_PALETTE.slate
];

export default function SalesCharts({ records }: Props) {
  
  // 1. DYNAMIC REVENUE TREND OVER TIME
  const trendData = useMemo(() => {
    if (records.length === 0) return [];
    
    // Check range duration
    const dates = records.map(r => new Date(r.date).getTime());
    const minDateObj = new Date(Math.min(...dates));
    const maxDateObj = new Date(Math.max(...dates));
    const dayDiff = (maxDateObj.getTime() - minDateObj.getTime()) / (1000 * 60 * 60 * 24);
    
    const groupByMonth = dayDiff > 65;
    const groups: { [key: string]: { label: string; totalSales: number; count: number } } = {};
    
    records.forEach(r => {
      let key = "";
      let label = "";
      
      if (groupByMonth) {
        const d = new Date(r.date);
        const year = d.getFullYear();
        const month = d.toLocaleString("id-ID", { month: "short" });
        key = `${year}-${String(d.getMonth()).padStart(2, "0")}`;
        label = `${month} ${year}`;
      } else {
        key = r.date;
        label = new Date(r.date).toLocaleDateString("id-ID", { day: "numeric", month: "short" });
      }
      
      if (!groups[key]) {
        groups[key] = { label, totalSales: 0, count: 0 };
      }
      groups[key].totalSales += r.total_price;
      groups[key].count += 1;
    });
    
    return Object.keys(groups)
      .sort()
      .map(key => ({
        key,
        name: groups[key].label,
        "Pendapatan": groups[key].totalSales,
        "Transaksi": groups[key].count
      }));
  }, [records]);

  // 2. CATEGORY CONTRIBUTION
  const categoryData = useMemo(() => {
    const groups: { [key: string]: { value: number; qty: number } } = {};
    records.forEach(r => {
      if (!groups[r.category]) {
        groups[r.category] = { value: 0, qty: 0 };
      }
      groups[r.category].value += r.total_price;
      groups[r.category].qty += r.quantity;
    });
    
    return Object.keys(groups).map(cat => ({
      name: cat,
      "Penjualan": groups[cat].value,
      "Unit": groups[cat].qty
    })).sort((a, b) => b.Penjualan - a.Penjualan);
  }, [records]);

  // 3. SALES REP PERFORMANCE
  const salesRepData = useMemo(() => {
    const groups: { [key: string]: { value: number; count: number } } = {};
    records.forEach(r => {
      if (!groups[r.sales_rep]) {
        groups[r.sales_rep] = { value: 0, count: 0 };
      }
      groups[r.sales_rep].value += r.total_price;
      groups[r.sales_rep].count += 1;
    });
    
    return Object.keys(groups).map(rep => ({
      name: rep,
      "Penjualan": groups[rep].value,
      "Transaksi": groups[rep].count
    })).sort((a, b) => b.Penjualan - a.Penjualan);
  }, [records]);

  // 4. TOP CITIES DISTRIBUTION
  const cityData = useMemo(() => {
    const groups: { [key: string]: { value: number; count: number } } = {};
    records.forEach(r => {
      if (!groups[r.city]) {
        groups[r.city] = { value: 0, count: 0 };
      }
      groups[r.city].value += r.total_price;
      groups[r.city].count += 1;
    });
    
    return Object.keys(groups).map(c => ({
      name: c,
      "Penjualan": groups[c].value,
      "Transaksi": groups[c].count
    })).sort((a, b) => b.Penjualan - a.Penjualan);
  }, [records]);

  // 5. CHANNEL SPLIT
  const channelData = useMemo(() => {
    const groups: { [key: string]: number } = {};
    records.forEach(r => {
      groups[r.channel] = (groups[r.channel] || 0) + r.total_price;
    });
    return Object.keys(groups).map(chan => ({
      name: chan,
      value: groups[chan]
    })).sort((a, b) => b.value - a.value);
  }, [records]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      {/* 1. Main Trend Area Chart */}
      <div className="lg:col-span-3 bg-white/90 backdrop-blur-md border border-slate-200/50 rounded-2xl p-6 shadow-[0_4px_25px_rgba(99,102,241,0.02)] hover:shadow-[0_8px_30px_rgba(99,102,241,0.05)] hover:border-indigo-100/60 transition-all duration-300">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <TrendingUp size={18} className="text-indigo-600" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">Tren Pendapatan Penjualan</h3>
          </div>
          <span className="text-[9px] font-bold font-mono text-slate-400 bg-slate-50 border border-slate-200/40 px-2.5 py-1 rounded-lg">
            Dikelompokkan secara otomatis
          </span>
        </div>
        
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trendData} margin={{ top: 10, right: 30, left: 10, bottom: 0 }}>
              <defs>
                <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={COLORS_PALETTE.indigo} stopOpacity={0.16} />
                  <stop offset="95%" stopColor={COLORS_PALETTE.indigo} stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis 
                dataKey="name" 
                tick={{ fontSize: 11, fill: "#64748b" }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis 
                tickFormatter={formatCompactRupiah} 
                tick={{ fontSize: 11, fill: "#64748b" }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip 
                formatter={(val: number) => [formatRupiah(val), "Pendapatan"]}
                labelStyle={{ fontWeight: "bold", color: "#1e293b" }}
                contentStyle={{ 
                  backgroundColor: "#ffffff", 
                  borderColor: "#e2e8f0", 
                  borderRadius: "12px",
                  fontSize: "12px",
                  boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.05)"
                }}
              />
              <Area 
                type="monotone" 
                dataKey="Pendapatan" 
                stroke={COLORS_PALETTE.indigo} 
                strokeWidth={3} 
                fillOpacity={1} 
                fill="url(#revenueGrad)" 
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 2. Brand Category Revenue & Segment performance */}
      <div className="bg-white/90 backdrop-blur-md border border-slate-200/50 rounded-2xl p-5 shadow-[0_4px_25px_rgba(99,102,241,0.02)] hover:shadow-[0_8px_30px_rgba(99,102,241,0.05)] hover:border-indigo-100/60 transition-all duration-300">
        <div className="flex items-center gap-2 mb-4">
          <BarChart3 size={18} className="text-indigo-600" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">Kontribusi Kategori</h3>
        </div>
        
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={categoryData} layout="vertical" margin={{ left: 10, right: 10 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
              <XAxis type="number" tickFormatter={formatCompactRupiah} tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis dataKey="name" type="category" tick={{ fontSize: 11, fill: "#475569" }} width={80} axisLine={false} tickLine={false} />
              <Tooltip
                formatter={(val: number) => [formatRupiah(val), "Penjualan"]}
                contentStyle={{ backgroundColor: "#ffffff", borderColor: "#e2e8f0", borderRadius: "8px", fontSize: "11px" }}
              />
              <Bar dataKey="Penjualan" radius={[0, 4, 4, 0]}>
                {categoryData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 3. Sales Agent Leaderboard */}
      <div className="bg-white/90 backdrop-blur-md border border-slate-200/50 rounded-2xl p-5 shadow-[0_4px_25px_rgba(99,102,241,0.02)] hover:shadow-[0_8px_30px_rgba(99,102,241,0.05)] hover:border-indigo-100/60 transition-all duration-300">
        <div className="flex items-center gap-2 mb-4">
          <Users size={18} className="text-indigo-600" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">Performa Sales Representative</h3>
        </div>
        
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={salesRepData} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tickFormatter={formatCompactRupiah} tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip
                formatter={(val: number) => [formatRupiah(val), "Penjualan"]}
                contentStyle={{ backgroundColor: "#ffffff", borderColor: "#e2e8f0", borderRadius: "8px", fontSize: "11px" }}
              />
              <Bar dataKey="Penjualan" fill={COLORS_PALETTE.teal} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 4. Top Cities Geography bar split */}
      <div className="bg-white/90 backdrop-blur-md border border-slate-200/50 rounded-2xl p-5 shadow-[0_4px_25px_rgba(99,102,241,0.02)] hover:shadow-[0_8px_30px_rgba(99,102,241,0.05)] hover:border-indigo-100/60 transition-all duration-300">
        <div className="flex items-center gap-2 mb-4">
          <Compass size={18} className="text-indigo-600" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">Penjualan Berdasarkan Wilayah</h3>
        </div>
        
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={cityData} layout="vertical" margin={{ left: 10, right: 10 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
              <XAxis type="number" tickFormatter={formatCompactRupiah} tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis dataKey="name" type="category" tick={{ fontSize: 11, fill: "#475569" }} width={80} axisLine={false} tickLine={false} />
              <Tooltip
                formatter={(val: number) => [formatRupiah(val), "Penjualan"]}
                contentStyle={{ backgroundColor: "#ffffff", borderColor: "#e2e8f0", borderRadius: "8px", fontSize: "11px" }}
              />
              <Bar dataKey="Penjualan" fill={COLORS_PALETTE.indigo} radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 5. Channel of Sale & Payment Methods Split (Pie and Stacked charts in secondary place or unified) */}
      <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50/50 p-6 rounded-2xl border border-indigo-50/40">
        
        {/* Left Side: Channel Share Pie Chart */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/60 shadow-xs hover:border-indigo-100 transition-colors">
          <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3 font-mono">Distribusi Kanal Penjualan (Revenue Share)</h4>
          <div className="h-56 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={channelData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {channelData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(val: number) => [formatRupiah(val), "Total Penjualan"]} />
                <Legend 
                  layout="horizontal" 
                  verticalAlign="bottom" 
                  align="center"
                  wrapperStyle={{ fontSize: "11px", paddingTop: "10px" }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right Side: Payment Methods Share Info / Recharts Bar */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/60 shadow-xs hover:border-indigo-100 transition-colors flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Landmark size={16} className="text-emerald-600" />
              <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">Analisis Metode Pembayaran Preferred</h4>
            </div>
            
            {/* Quick Metrics display */}
            <div className="space-y-3 mt-3">
              {useMemo(() => {
                const total = records.reduce((acc, r) => acc + r.total_price, 0);
                const payGroups: { [key: string]: number } = {};
                records.forEach(r => {
                  payGroups[r.payment_method] = (payGroups[r.payment_method] || 0) + r.total_price;
                });
                return Object.keys(payGroups)
                  .map(method => ({
                    method,
                    value: payGroups[method],
                    percent: total > 0 ? (payGroups[method] / total) * 100 : 0
                  }))
                  .sort((a, b) => b.value - a.value);
              }, [records]).map((item, idx) => (
                <div key={item.method} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-600">{item.method}</span>
                    <span className="text-slate-900">{formatRupiah(item.value)} <span className="text-slate-400">({item.percent.toFixed(1)}%)</span></span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div 
                      className="h-full rounded-full transition-all duration-500" 
                      style={{ 
                        width: `${item.percent}%`,
                        backgroundColor: CHART_COLORS[idx % CHART_COLORS.length]
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
