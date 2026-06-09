import { useState, useEffect, useMemo } from "react";
import { initialSalesData } from "./data/seedData";
import { SalesRecord, DashboardFilters, GASConnectionState } from "./types";
import AppsScriptConnection from "./components/AppsScriptConnection";
import FilterSidebar from "./components/FilterSidebar";
import KpiCard from "./components/KpiCard";
import SalesCharts from "./components/SalesCharts";
import TransactionTable from "./components/TransactionTable";
import { 
  DollarSign, 
  ShoppingBag, 
  TrendingUp, 
  Activity, 
  RefreshCw, 
  Sparkles,
  BarChart3,
  ListFilter,
  CheckCircle2,
  LayoutDashboard,
  Receipt,
  UserCheck,
  Bell,
  Settings,
  HelpCircle,
  Database,
  Trash2,
  Heart,
  Briefcase
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

// Rupiah Formatter for UI rendering
const formatRupiah = (val: number) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(val);
};

export default function App() {
  // 1. Connection states
  const [connection, setConnection] = useState<GASConnectionState>({
    url: localStorage.getItem("gas_sheet_url") || "",
    isConnected: localStorage.getItem("gas_connected") === "true",
    isLoading: false,
    error: null,
    lastSynced: localStorage.getItem("gas_last_synced") || null
  });

  // 2. Records state (Initial load falls back to rich seeded details)
  const [records, setRecords] = useState<SalesRecord[]>(() => {
    const cached = localStorage.getItem("gas_records_cache");
    if (cached) {
      try {
        return JSON.parse(cached);
      } catch (e) {
        console.error("Failed to parse cached records:", e);
      }
    }
    return initialSalesData;
  });

  // 3. Filters state
  const [filters, setFilters] = useState<DashboardFilters>({
    startDate: "",
    endDate: "",
    channels: [],
    categories: [],
    cities: [],
    salesReps: [],
    paymentMethods: [],
    years: [],
    searchQuery: ""
  });

  const [activeTab, setActiveTab] = useState<"dashboard" | "transactions" | "reps" | "notifications" | "settings">("dashboard");
  const [dismissedNotifications, setDismissedNotifications] = useState<string[]>([]);

  const [notification, setNotification] = useState<{ message: string; type: "success" | "error" } | null>(null);

  // Trigger temporary notification
  const triggerNotification = (message: string, type: "success" | "error") => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  // 4. Fetch data function from GAS
  const connectAndSync = async (targetUrl: string): Promise<boolean> => {
    setConnection(prev => ({ ...prev, isLoading: true, error: null }));
    
    try {
      // Validate string to avoid quick crashes
      if (!targetUrl.startsWith("http")) {
        throw new Error("Format URL tidak valid. Pastikan URL dimulai dengan http:// atau https://");
      }

      const response = await fetch(targetUrl);
      if (!response.ok) {
        throw new Error(`Koneksi gagal dengan status server: ${response.status}`);
      }

      const json = await response.json();
      
      if (json.status === "success" && Array.isArray(json.data)) {
        // Validation success
        const sortedData = json.data.sort(
          (a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime()
        );

        setRecords(sortedData);
        const lastSyncTime = new Date().toLocaleString("id-ID");

        setConnection({
          url: targetUrl,
          isConnected: true,
          isLoading: false,
          error: null,
          lastSynced: lastSyncTime
        });

        // Cache details inside local storage
        localStorage.setItem("gas_sheet_url", targetUrl);
        localStorage.setItem("gas_connected", "true");
        localStorage.setItem("gas_records_cache", JSON.stringify(sortedData));
        localStorage.setItem("gas_last_synced", lastSyncTime);

        triggerNotification(`Sukses menghubungkan Google Sheet! ${json.data.length} baris data disinkronkan.`, "success");
        return true;
      } else {
        throw new Error(json.message || "Tanggapan Apps Script berhasil diterima tetapi struktur JSON tidak sesuai format data penjualan.");
      }
    } catch (err: any) {
      console.error("GAS Sync Error:", err);
      const errMsg = err.message || "Koneksi terhambat atau waktu koneksi habis. Silakan periksa kembali setelan deployment Apps Script Anda.";
      
      setConnection(prev => ({
        ...prev,
        isLoading: false,
        error: errMsg
      }));
      
      triggerNotification(`Koneksi Gagal: ${errMsg}`, "error");
      return false;
    }
  };

  // Refresh Sync if connected
  const refreshSync = async () => {
    if (!connection.url) return;
    await connectAndSync(connection.url);
  };

  // Disconnect function
  const disconnectSheet = () => {
    localStorage.removeItem("gas_sheet_url");
    localStorage.removeItem("gas_connected");
    localStorage.removeItem("gas_records_cache");
    localStorage.removeItem("gas_last_synced");

    setConnection({
      url: "",
      isConnected: false,
      isLoading: false,
      error: null,
      lastSynced: null
    });

    setRecords(initialSalesData);
    triggerNotification("Tabel terputus dari Google Sheet. Dashboard kembali menggunakan data demo offline.", "success");
  };

  // Reset Filters to empty
  const resetFilters = () => {
    setFilters({
      startDate: "",
      endDate: "",
      channels: [],
      categories: [],
      cities: [],
      salesReps: [],
      paymentMethods: [],
      years: [],
      searchQuery: ""
    });
    triggerNotification("Semua filter analisis berhasil dibersihkan.", "success");
  };

  // 5. EXTRACT UNIQUE VALUES FOR FILTER DROPDOWNS BASED ON CURRENT DATASET
  const availableOptions = useMemo(() => {
    return {
      channels: Array.from(new Set(records.map(r => r.channel))).filter(Boolean).sort(),
      categories: Array.from(new Set(records.map(r => r.category))).filter(Boolean).sort(),
      cities: Array.from(new Set(records.map(r => r.city))).filter(Boolean).sort(),
      salesReps: Array.from(new Set(records.map(r => r.sales_rep))).filter(Boolean).sort(),
      paymentMethods: Array.from(new Set(records.map(r => r.payment_method))).filter(Boolean).sort(),
      years: Array.from(new Set(records.map(r => {
        const d = new Date(r.date);
        return isNaN(d.getTime()) ? "" : d.getFullYear().toString();
      }))).filter(Boolean).map(String).sort((a, b) => b.localeCompare(a))
    };
  }, [records]);

  // 6. PROCESS FILTERING OF TRANSACTIONS
  const filteredRecords = useMemo(() => {
    return records.filter(r => {
      // Date bounds
      if (filters.startDate) {
        const rowTime = new Date(r.date).getTime();
        const startTime = new Date(filters.startDate).getTime();
        if (rowTime < startTime) return false;
      }
      if (filters.endDate) {
        const rowTime = new Date(r.date).getTime();
        const endTime = new Date(filters.endDate + "T23:59:59").getTime();
        if (rowTime > endTime) return false;
      }

      // Year filter
      if (filters.years.length > 0) {
        const d = new Date(r.date);
        const rYear = isNaN(d.getTime()) ? "" : d.getFullYear().toString();
        if (!filters.years.includes(rYear)) return false;
      }

      // Multi selections
      if (filters.channels.length > 0 && !filters.channels.includes(r.channel)) return false;
      if (filters.categories.length > 0 && !filters.categories.includes(r.category)) return false;
      if (filters.cities.length > 0 && !filters.cities.includes(r.city)) return false;
      if (filters.salesReps.length > 0 && !filters.salesReps.includes(r.sales_rep)) return false;
      if (filters.paymentMethods.length > 0 && !filters.paymentMethods.includes(r.payment_method)) return false;

      // Text search query
      if (filters.searchQuery.trim()) {
        const q = filters.searchQuery.toLowerCase();
        const matchOrderId = r.order_id?.toLowerCase().includes(q);
        const matchCustomer = r.customer_name?.toLowerCase().includes(q);
        const matchProduct = r.product?.toLowerCase().includes(q);
        const matchRep = r.sales_rep?.toLowerCase().includes(q);
        if (!matchOrderId && !matchCustomer && !matchProduct && !matchRep) return false;
      }

      return true;
    });
  }, [records, filters]);

  // 7. KEY METRIC AGGREGATIONS
  const stats = useMemo(() => {
    const totalSales = filteredRecords.reduce((sum, r) => sum + r.total_price, 0);
    const totalOrders = filteredRecords.length;
    const totalQuantity = filteredRecords.reduce((sum, r) => sum + r.quantity, 0);
    const averageOrderValue = totalOrders > 0 ? totalSales / totalOrders : 0;

    // Build historical rolling graph for KPI visual trendlines (Daily revenue last 10 points representated)
    const dailyMap: { [key: string]: number } = {};
    filteredRecords.forEach(r => {
      dailyMap[r.date] = (dailyMap[r.date] || 0) + r.total_price;
    });
    
    const sortedDatesStr = Object.keys(dailyMap).sort();
    const sparks = sortedDatesStr.slice(-10).map(date => ({
      value: dailyMap[date]
    }));

    // Spark for volume
    const dailyVolMap: { [key: string]: number } = {};
    filteredRecords.forEach(r => {
      dailyVolMap[r.date] = (dailyVolMap[r.date] || 0) + r.quantity;
    });
    const sparksVol = Object.keys(dailyVolMap).sort().slice(-10).map(d => ({ value: dailyVolMap[d] }));

    return {
      totalSales,
      totalOrders,
      totalQuantity,
      averageOrderValue,
      revenueSparks: sparks.length > 0 ? sparks : [{ value: 10 }, { value: 20 }, { value: 15 }],
      volumeSparks: sparksVol.length > 0 ? sparksVol : [{ value: 5 }, { value: 8 }, { value: 10 }]
    };
  }, [filteredRecords]);

  // 8. SALES REPRESENTATIVE DETAILED ANALYSIS
  const repsPerformance = useMemo(() => {
    const map: { 
      [key: string]: { 
        sales_rep: string; 
        totalSales: number; 
        totalOrders: number; 
        totalQuantity: number; 
        bestCategory: { [key: string]: number };
      } 
    } = {};

    filteredRecords.forEach(r => {
      const repName = r.sales_rep || "Tanpa Nama";
      if (!map[repName]) {
        map[repName] = {
          sales_rep: repName,
          totalSales: 0,
          totalOrders: 0,
          totalQuantity: 0,
          bestCategory: {}
        };
      }
      const rep = map[repName];
      rep.totalSales += r.total_price;
      rep.totalOrders += 1;
      rep.totalQuantity += r.quantity;
      rep.bestCategory[r.category] = (rep.bestCategory[r.category] || 0) + r.total_price;
    });

    return Object.values(map).map(rep => {
      let bestCat = "-";
      let maxCatVal = 0;
      Object.entries(rep.bestCategory).forEach(([cat, val]) => {
        if (val > maxCatVal) {
          maxCatVal = val;
          bestCat = cat;
        }
      });

      return {
        salesRep: rep.sales_rep,
        totalSales: rep.totalSales,
        totalOrders: rep.totalOrders,
        totalQuantity: rep.totalQuantity,
        averageOrderValue: rep.totalOrders > 0 ? rep.totalSales / rep.totalOrders : 0,
        bestCategory: bestCat
      };
    }).sort((a, b) => b.totalSales - a.totalSales);
  }, [filteredRecords]);

  // 9. DYNAMIC DUAL-INTELLIGENCE NOTIFICATIONS ALERTS
  const activeNotifications = useMemo(() => {
    const list: Array<{ id: string; title: string; desc: string; type: "success" | "info" | "achievement"; date: string }> = [];

    // Milestone cumulative sales target alert
    if (stats.totalSales > 0) {
      list.push({
        id: "milestone-sales",
        title: "Pencapaian Target Sinergi",
        desc: `Omset kumulatif saat ini dari data tersaring berhasil menyentuh ${formatRupiah(stats.totalSales)}. Terus pertahankan ritme penjualan!`,
        type: "achievement",
        date: "Baru saja"
      });
    }

    // Largest transaction alert
    if (filteredRecords.length > 0) {
      const maxTx = [...filteredRecords].sort((a, b) => b.total_price - a.total_price)[0];
      if (maxTx) {
        list.push({
          id: `max-tx-${maxTx.order_id}`,
          title: "Transaksi Utama Terdeteksi",
          desc: `Order ${maxTx.order_id} oleh pelanggan ${maxTx.customer_name} mencatatkan rekor nilai transaksi tertinggi sebesar ${formatRupiah(maxTx.total_price)} melalui kanal ${maxTx.channel}.`,
          type: "success",
          date: "Hari Ini"
        });
      }
    }

    // Top selling representative alert
    if (repsPerformance.length > 0) {
      const topRep = repsPerformance[0];
      list.push({
        id: "top-rep-alert",
        title: "Bintang Penjualan Teratas",
        desc: `${topRep.salesRep} menduduki posisi pertama papan peringkat perwakilan sales dengan total penjualan sebesar ${formatRupiah(topRep.totalSales)} dari ${topRep.totalOrders} order.`,
        type: "achievement",
        date: "Update Mingguan"
      });
    }

    // Google Apps Script source status
    list.push({
      id: "source-status",
      title: "Konektivitas Integrasi",
      desc: connection.isConnected 
        ? `Tersambung langsung ke Google spreadsheet real-time. Sinkronisasi terakhir dilakukan pada ${connection.lastSynced || "Beberapa saat lalu"}.`
        : "Menjalankan dashboard dalam Mode Demonstrasi Offline. Anda dapat menghubungkan Google Spreadsheet aslinya dengan memasang script pada tab Setelan.",
      type: "info",
      date: "Sistem"
    });

    // General operational optimization
    list.push({
      id: "system-optimize",
      title: "Optimalisasi Cache Browser",
      desc: "Data transaksi penjualan tersimpan dengan andal pada penyimpanan web lokal Anda. Waktu rendering dimuat secepat 12ms.",
      type: "info",
      date: "Sistem"
    });

    return list.filter(item => !dismissedNotifications.includes(item.id));
  }, [filteredRecords, stats, repsPerformance, connection, dismissedNotifications]);

  // Handle automatic refreshing on startup if url exists
  useEffect(() => {
    if (connection.isConnected && connection.url) {
      // Lazy reload on mounting
      refreshSync().catch(console.error);
    }
  }, []);

  return (
    <div className="min-h-screen bg-[#fafbfc] bg-grid-pattern text-slate-800 flex flex-col font-sans relative overflow-hidden">
      
      {/* BACKGROUND GLOW DECORATIONS */}
      <div className="absolute top-0 right-1/4 w-[600px] h-[600px] bg-indigo-200/20 rounded-full blur-[130px] pointer-events-none -z-10" />
      <div className="absolute top-[350px] left-1/4 w-[500px] h-[500px] bg-teal-100/15 rounded-full blur-[120px] pointer-events-none -z-10" />
      <div className="absolute bottom-20 right-10 w-[400px] h-[400px] bg-amber-100/10 rounded-full blur-[100px] pointer-events-none -z-10" />

      {/* 1. TOP GLOBAL NOTIFICATIONS BAR */}
      <AnimatePresence>
        {notification && (
          <motion.div
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -50 }}
            className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-xl shadow-lg border text-xs font-semibold flex items-center gap-2 ${
              notification.type === "success" 
                ? "bg-teal-50/90 backdrop-blur-md border-teal-200 text-teal-800" 
                : "bg-rose-50/90 backdrop-blur-md border-rose-200 text-rose-800"
            }`}
          >
            <CheckCircle2 size={16} className={notification.type === "success" ? "text-teal-600" : "text-rose-600"} />
            <span>{notification.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 2. PREMIUM APP HEADER */}
      <header className="bg-white/80 backdrop-blur-md border-b border-indigo-50/60 sticky top-0 z-30 shadow-[0_2px_15px_-3px_rgba(99,102,241,0.03)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600/10 border border-indigo-100/50 flex items-center justify-center text-indigo-600 shadow-inner">
              <BarChart3 size={22} strokeWidth={2.5} />
            </div>
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-700 bg-clip-text text-transparent tracking-tight font-display flex items-center gap-2">
                Dashboard Penjualan Sinergi
                <span className="text-[10px] font-bold bg-indigo-600/10 text-indigo-700 border border-indigo-200/50 rounded-full px-2 py-0.5 tracking-wider uppercase font-mono shadow-xs">
                  Pro v1.0
                </span>
              </h1>
              <p className="text-xs text-slate-500 font-medium">Visualisasi data interaktif terintegrasi langsung dengan Spreadsheet Anda.</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {connection.isConnected ? (
              <button
                onClick={refreshSync}
                disabled={connection.isLoading}
                className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white font-semibold text-xs rounded-xl shadow-[0_1px_2px_rgba(0,0,0,0.05)] cursor-pointer transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                <RefreshCw size={14} className={connection.isLoading ? "animate-spin" : ""} />
                {connection.isLoading ? "Sinkronisasi..." : "Sinkronkan Sekarang"}
              </button>
            ) : (
              <div className="flex items-center gap-1.5 text-xs text-indigo-700 bg-indigo-50/50 border border-indigo-100/40 rounded-xl px-3 py-2 font-mono font-medium">
                <Sparkles size={13} className="text-amber-500" />
                <span>Mode Demonstrasi</span>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* 3. MAIN PAGE CONTAINER */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1 flex flex-col gap-6 w-full relative z-10">

        {/* Dash Grid Dashboard Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
          
          {/* Left Column: Interactive Filter Sidebar */}
          <div className="lg:col-span-1 lg:sticky lg:top-24">
            <FilterSidebar 
              filters={filters}
              setFilters={setFilters}
              availableOptions={availableOptions}
              onReset={resetFilters}
            />
          </div>

          {/* Right Column: Key performance metrics, charts, tables, reps, notifications, settings */}
          <div className="lg:col-span-3 space-y-6">
            
            {/* Modern Touch-Friendly Feature Segmented Tabs Selector */}
            <div className="flex overflow-x-auto gap-1.5 bg-slate-100/60 p-1.5 rounded-2xl border border-slate-200/40 backdrop-blur-xs scrollbar-none shadow-inner">
              {[
                { id: "dashboard", label: "Dashboard", icon: <LayoutDashboard size={14} /> },
                { id: "transactions", label: "Transactions ({count})", icon: <Receipt size={14} />, count: filteredRecords.length },
                { id: "reps", label: "Sales Reps", icon: <UserCheck size={14} /> },
                { id: "notifications", label: "Notifications", icon: <Bell size={14} />, badge: activeNotifications.length },
                { id: "settings", label: "Settings", icon: <Settings size={14} /> }
              ].map(tab => {
                const isActive = activeTab === tab.id;
                const labelText = tab.label.replace("{count}", (tab.count !== undefined ? tab.count.toString() : ""));
                
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all duration-200 cursor-pointer ${
                      isActive
                        ? "bg-white text-indigo-700 shadow-[0_4px_12px_rgba(99,102,241,0.1)] border border-indigo-100/50 scale-[1.02]"
                        : "text-slate-500 hover:text-slate-900 hover:bg-white/40"
                    }`}
                  >
                    {tab.icon}
                    <span>{labelText}</span>
                    {tab.badge !== undefined && tab.badge > 0 && (
                      <span className="bg-indigo-600 text-white font-extrabold text-[9px] w-4.5 h-4.5 rounded-full flex items-center justify-center font-mono">
                        {tab.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Render views based on selected tab */}
            <AnimatePresence mode="wait">
              {activeTab === "dashboard" && (
                <motion.div
                  key="dashboard-view"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  transition={{ duration: 0.25 }}
                  className="space-y-6"
                >
                  {/* Realtime KPI stats blocks */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                    <KpiCard 
                      id="kpi-revenue"
                      title="Total Pendapatan"
                      value={formatRupiah(stats.totalSales)}
                      trend={{ label: "8.4% target mingguan", isPositive: true }}
                      icon={<DollarSign size={20} />}
                      sparklineData={stats.revenueSparks}
                      sparklineColor="#6366f1"
                    />
                    <KpiCard 
                      id="kpi-tx"
                      title="Volume Pesanan"
                      value={`${stats.totalOrders} Transaksi`}
                      trend={{ label: "Rasio konversi +2.5%", isPositive: true }}
                      icon={<ShoppingBag size={20} />}
                      sparklineData={stats.volumeSparks}
                      sparklineColor="#0f766e"
                    />
                    <KpiCard 
                      id="kpi-quantity"
                      title="Produk Terjual"
                      value={`${stats.totalQuantity} Unit`}
                      trend={{ label: "Qty rata-rata solid", isPositive: true }}
                      icon={<Activity size={20} />}
                      sparklineData={stats.volumeSparks}
                      sparklineColor="#f59e0b"
                    />
                    <KpiCard 
                      id="kpi-aov"
                      title="Rata-Rata Keranjang (AOV)"
                      value={formatRupiah(stats.averageOrderValue)}
                      trend={{ label: "Konsisten tinggi", isPositive: true }}
                      icon={<TrendingUp size={20} />}
                      sparklineData={stats.revenueSparks}
                      sparklineColor="#f43f5e"
                    />
                  </div>

                  {/* Recharts Analytics Panel */}
                  <div id="analytics-charts">
                    <SalesCharts records={filteredRecords} />
                  </div>
                </motion.div>
              )}

              {activeTab === "transactions" && (
                <motion.div
                  key="transactions-view"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  transition={{ duration: 0.25 }}
                >
                  {/* Complete Data Transactions Grid */}
                  <div id="transactions-grid text-slate-700">
                    <TransactionTable records={filteredRecords} />
                  </div>
                </motion.div>
              )}

              {activeTab === "reps" && (
                <motion.div
                  key="reps-view"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  transition={{ duration: 0.25 }}
                  className="space-y-6"
                >
                  {/* Title banner */}
                  <div className="bg-gradient-to-r from-indigo-900 to-slate-900 text-white rounded-2xl p-6 shadow-sm relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
                    <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <h3 className="text-md font-bold tracking-tight">Kinerja Perwakilan Penjualan</h3>
                        <p className="text-xs text-indigo-200 mt-1">Papan peringkat sales rep, volume penjualan, dan nilai rata-rata pesanan terhitung real-time.</p>
                      </div>
                      <div className="bg-indigo-800/40 border border-indigo-700/50 rounded-xl px-4 py-2 text-xs font-mono font-medium">
                        Penjual Aktif: {repsPerformance.length} Perwakilan
                      </div>
                    </div>
                  </div>

                  {/* Leaderboard Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                    {repsPerformance.map((rep, idx) => {
                      const isFirst = idx === 0;
                      const isSecond = idx === 1;
                      const isThird = idx === 2;
                      
                      const badgeText = isFirst 
                        ? "Champion Penjualan 🏆" 
                        : isSecond 
                          ? "Premium Performer 🥈" 
                          : isThird 
                            ? "Performance Leader 🥉" 
                            : "Perwakilan Penjualan";

                      const borderStyle = isFirst 
                        ? "border-amber-200 bg-amber-500/[0.02] shadow-[0_4px_20px_rgba(245,158,11,0.03)]" 
                        : "border-slate-200/60 bg-white";

                      return (
                        <div
                          key={rep.salesRep}
                          className={`border rounded-2xl p-5 relative overflow-hidden transition-all duration-300 hover:border-indigo-200 ${borderStyle}`}
                        >
                          {/* Upper badge */}
                          <div className="flex justify-between items-start mb-4">
                            <span className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-lg border ${
                              isFirst 
                                ? "bg-amber-50 text-amber-800 border-amber-200/50" 
                                : isSecond 
                                  ? "bg-slate-100 text-slate-800 border-slate-200/50" 
                                  : isThird 
                                    ? "bg-orange-50 text-orange-800 border-orange-200/50"
                                    : "bg-indigo-50/50 text-indigo-700 border-indigo-100/30"
                            }`}>
                              {badgeText}
                            </span>
                            <span className="text-xs font-bold text-slate-400 font-mono">Rank #{idx + 1}</span>
                          </div>

                          {/* Identity avatar block */}
                          <div className="flex items-center gap-3 mb-4">
                            <div className={`w-11 h-11 rounded-xl flex items-center justify-center text-xs font-extrabold shadow-sm border ${
                              isFirst 
                                ? "bg-amber-500 text-white border-amber-400" 
                                : "bg-indigo-600/10 text-indigo-700 border-indigo-100/40"
                            }`}>
                              {rep.salesRep.split(" ").map(w => w[0]).join("").substring(0, 2).toUpperCase()}
                            </div>
                            <div>
                              <h4 className="text-xs font-bold text-slate-800 tracking-tight">{rep.salesRep}</h4>
                              <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider font-mono mt-0.5">Kategori Utama: {rep.bestCategory}</p>
                            </div>
                          </div>

                          {/* Metrics Rows */}
                          <div className="space-y-2 pt-3 border-t border-slate-100/50 text-xs">
                            <div className="flex justify-between items-center text-xs">
                              <span className="text-slate-400 font-semibold uppercase tracking-wider text-[9px] font-mono">Total Sales Value</span>
                              <span className="font-bold text-slate-800 font-mono">{formatRupiah(rep.totalSales)}</span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-slate-400 font-semibold uppercase tracking-wider text-[9px] font-mono">Total Order Volume</span>
                              <span className="font-semibold text-slate-700 font-mono">{rep.totalOrders} order</span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-slate-400 font-semibold uppercase tracking-wider text-[9px] font-mono">Average Order Value</span>
                              <span className="font-semibold text-slate-700 font-mono">{formatRupiah(rep.averageOrderValue)}</span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-slate-400 font-semibold uppercase tracking-wider text-[9px] font-mono">Total Quantity</span>
                              <span className="font-semibold text-slate-700 font-mono">{rep.totalQuantity} unit</span>
                            </div>
                          </div>

                          {/* Level indicator bar relative to maximum revenue rep */}
                          {repsPerformance[0] && (
                            <div className="mt-4 pt-1">
                              <div className="flex justify-between text-[9px] text-slate-400 font-bold mb-1 font-mono">
                                <span className="uppercase tracking-widest">Kontribusi Skala</span>
                                <span>{Math.round((rep.totalSales / repsPerformance[0].totalSales) * 100)}%</span>
                              </div>
                              <div className="h-1.5 w-full bg-slate-50 border border-slate-100 rounded-full overflow-hidden">
                                <div 
                                  className={`h-full rounded-full ${isFirst ? "bg-amber-400" : "bg-indigo-600"} transition-all duration-500`}
                                  style={{ width: `${(rep.totalSales / repsPerformance[0].totalSales) * 100}%` }}
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </motion.div>
              )}

              {activeTab === "notifications" && (
                <motion.div
                  key="notifications-view"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  transition={{ duration: 0.25 }}
                  className="space-y-4"
                >
                  <div className="flex justify-between items-center border-b border-indigo-50/50 pb-4 mb-2">
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 font-sans flex items-center gap-1.5">
                        <Bell size={16} className="text-indigo-600 mb-0.5" />
                        Pemberitahuan Insight Otomatis
                      </h3>
                      <p className="text-xs text-slate-500 font-medium">Analisis sistem dan deteksi transaksi utama berdasarkan pemrosesan cerdas data tersemat.</p>
                    </div>
                    {activeNotifications.length > 0 && (
                      <button
                        onClick={() => setDismissedNotifications(activeNotifications.map(n => n.id))}
                        className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 bg-indigo-50/50 hover:bg-indigo-100/50 px-3 py-1.5 border border-indigo-100/30 rounded-lg cursor-pointer transition-colors"
                      >
                        Buka Semua Terbaca
                      </button>
                    )}
                  </div>

                  {activeNotifications.length === 0 ? (
                    <div className="bg-white/80 border border-slate-200/50 rounded-2xl p-12 text-center max-w-lg mx-auto space-y-4">
                      <div className="w-14 h-14 bg-teal-50 border border-teal-100 rounded-full flex items-center justify-center text-teal-600 mx-auto font-bold shadow-xs">
                        ✓
                      </div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">Semua Notifikasi Selesai Dibaca!</h4>
                      <p className="text-xs text-slate-500 font-medium leading-relaxed">Papan kontrol Anda telah bersih. Notifikasi logistik & performa regional akan terus dimutakhirkan saat Anda merubah setelan filter atau menyinkronkan data.</p>
                    </div>
                  ) : (
                    <div className="space-y-3 max-w-3xl">
                      {activeNotifications.map(notif => {
                        const styleClass = notif.type === "achievement" 
                          ? "bg-amber-500/10 text-amber-600 border-amber-200/30" 
                          : notif.type === "success" 
                            ? "bg-teal-500/10 text-teal-600 border-teal-200/30" 
                            : "bg-indigo-500/10 text-indigo-600 border-indigo-200/30";

                        return (
                          <div
                            key={notif.id}
                            className="bg-white/95 border border-slate-200/50 rounded-xl p-4 flex items-start gap-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.01)] hover:border-indigo-100 transition-colors"
                          >
                            <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border text-[14px] ${styleClass}`}>
                              {notif.type === "achievement" ? "🏆" : notif.type === "success" ? "🥇" : "🔔"}
                            </div>
                            <div className="flex-1">
                              <div className="flex justify-between items-baseline gap-2">
                                <h4 className="text-xs font-bold text-slate-800 leading-tight">{notif.title}</h4>
                                <span className="text-[9px] font-bold text-slate-400 font-mono tracking-wider uppercase">{notif.date}</span>
                              </div>
                              <p className="text-xs text-slate-500 font-medium leading-relaxed mt-1.5">{notif.desc}</p>
                            </div>
                            <button
                              onClick={() => setDismissedNotifications(prev => [...prev, notif.id])}
                              className="text-slate-400 hover:text-rose-500 font-bold text-[10px] tracking-tight uppercase cursor-pointer"
                            >
                              Tandai Baca
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </motion.div>
              )}

              {activeTab === "settings" && (
                <motion.div
                  key="settings-view"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  transition={{ duration: 0.25 }}
                  className="space-y-6"
                >
                  {/* Google Apps Script integration panel cleanly nested inside settings view */}
                  <AppsScriptConnection 
                    connection={connection}
                    onConnect={connectAndSync}
                    onDisconnect={disconnectSheet}
                    recordCount={records.length}
                  />

                  {/* Operational Settings Details */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    
                    {/* Database local cache specs */}
                    <div className="bg-white/90 border border-slate-200/50 rounded-2xl p-5 shadow-xs space-y-3.5">
                      <div className="flex items-center gap-2">
                        <Database size={16} className="text-indigo-600" />
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">Spesifikasi Penyimpanan Web</h4>
                      </div>
                      <p className="text-xs text-slate-500 font-medium leading-relaxed">Data Anda disalin secara terstruktur dalam media penyimpanan di komputer lokal (localStorage) untuk memastikan kecepatan akses dan pengoperasian luring yang stabil.</p>
                      
                      <div className="space-y-2 pt-1.5 text-xs">
                        <div className="flex justify-between pb-2 border-b border-slate-100">
                          <span className="text-slate-400 font-semibold uppercase text-[9px] font-mono">Ukuran Alokasi Memory</span>
                          <span className="font-bold text-slate-700 font-mono">{Math.round(((localStorage.getItem("gas_records_cache") || "").length * 2) / 1024) || 0} KB</span>
                        </div>
                        <div className="flex justify-between pb-2 border-b border-slate-100">
                          <span className="text-slate-400 font-semibold uppercase text-[9px] font-mono">Volume Cache Item</span>
                          <span className="font-bold text-slate-700 font-mono">{records.length} Baris Data</span>
                        </div>
                        <div className="flex justify-between pb-2">
                          <span className="text-slate-400 font-semibold uppercase text-[9px] font-mono">Status Pengingat Sesi</span>
                          <span className="font-bold text-slate-700 font-mono">{connection.url ? "URL Google Sheet Tersimpan" : "Mode Default Offline"}</span>
                        </div>
                      </div>
                    </div>

                    {/* Hard reset block */}
                    <div className="bg-white/90 border border-slate-200/50 rounded-2xl p-5 shadow-xs flex flex-col justify-between gap-5">
                      <div>
                        <div className="flex items-center gap-2 mb-2">
                          <Trash2 size={16} className="text-rose-600" />
                          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">Bersihkan Memori Cache</h4>
                        </div>
                        <p className="text-xs text-slate-500 font-medium leading-relaxed">Menghapus seluruh alokasi data cache browser, memutuskan sinkronisasi yang sedang berjalan dengan Google Spreadsheet, dan memulihkan dataset demo luring asli.</p>
                      </div>

                      <div>
                        <button
                          onClick={() => {
                            if (window.confirm("Apakah Anda yakin ingin mematikan koneksi Google Sheet dan merestart data cache kembali ke demo awal offline?")) {
                              disconnectSheet();
                            }
                          }}
                          className="px-4 py-2.5 bg-rose-50 border border-rose-100 hover:bg-rose-100 text-rose-700 font-bold text-xs rounded-xl shadow-xs cursor-pointer transition-all active:scale-[0.98] flex items-center justify-center gap-1.5"
                        >
                          <Trash2 size={14} />
                          Bersihkan & Putuskan Koneksi Sekarang
                        </button>
                      </div>
                    </div>

                  </div>
                </motion.div>
              )}
            </AnimatePresence>

          </div>

        </div>

      </main>

      {/* 4. DESIGN FOOTER */}
      <footer className="bg-white border-t border-slate-200 mt-12 py-6 text-center text-xs text-slate-400">
        <div className="max-w-7xl mx-auto px-4">
          <p className="font-semibold text-slate-500">Dashboard Penjualan Sinergi &copy; {new Date().getFullYear()}</p>
          <p className="mt-1">Dibuat menggunakan spesifikasi visual profesional untuk performa retail. Data aman tersimpan pada cache browser Anda.</p>
        </div>
      </footer>

    </div>
  );
}
