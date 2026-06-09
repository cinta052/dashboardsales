import { Search, Calendar, Filter, RotateCcw, ChevronDown, CheckSquare, Square, Check } from "lucide-react";
import React, { useState } from "react";
import { DashboardFilters } from "../types";
import { motion, AnimatePresence } from "motion/react";

interface Props {
  filters: DashboardFilters;
  setFilters: React.Dispatch<React.SetStateAction<DashboardFilters>>;
  availableOptions: {
    channels: string[];
    categories: string[];
    cities: string[];
    salesReps: string[];
    paymentMethods: string[];
    years: string[];
  };
  onReset: () => void;
}

export default function FilterSidebar({ filters, setFilters, availableOptions, onReset }: Props) {
  const [openSections, setOpenSections] = useState<{ [key: string]: boolean }>({
    year: true,
    channel: true,
    category: true,
    city: false,
    rep: false,
    payment: false,
  });

  const toggleSection = (section: string) => {
    setOpenSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFilters(prev => ({ ...prev, searchQuery: e.target.value }));
  };

  const handleDateChange = (field: "startDate" | "endDate", value: string) => {
    setFilters(prev => ({ ...prev, [field]: value }));
  };

  const toggleMultiSelectValue = (field: keyof DashboardFilters, value: string) => {
    setFilters(prev => {
      const currentList = prev[field] as string[];
      const newList = currentList.includes(value)
        ? currentList.filter(item => item !== value)
        : [...currentList, value];
      return { ...prev, [field]: newList };
    });
  };

  const setDatePreset = (preset: "all" | "2024" | "2025" | "last30") => {
    const today = new Date();
    let start = "";
    let end = "";

    if (preset === "2024") {
      start = "2024-01-01";
      end = "2024-12-31";
    } else if (preset === "2025") {
      start = "2025-01-01";
      end = "2025-12-31";
    } else if (preset === "last30") {
      const past30 = new Date();
      past30.setDate(today.getDate() - 30);
      start = past30.toISOString().split("T")[0];
      end = today.toISOString().split("T")[0];
    } else {
      // All time
      start = "";
      end = "";
    }

    setFilters(prev => ({ ...prev, startDate: start, endDate: end }));
  };

  // Helper render for multi selection section
  const renderMultiSelect = (
    title: string,
    sectionKey: string,
    filterKey: keyof DashboardFilters,
    options: string[]
  ) => {
    const isOpen = openSections[sectionKey];
    const selectedValues = filters[filterKey] as string[];

    return (
      <div className="border-b border-slate-100 pb-3 mb-3">
        <button
          onClick={() => toggleSection(sectionKey)}
          className="flex items-center justify-between w-full py-1 text-xs font-semibold uppercase tracking-wider text-slate-500 hover:text-slate-900 transition-colors"
        >
          <span>{title} {selectedValues.length > 0 && `(${selectedValues.length})`}</span>
          <ChevronDown
            size={14}
            className={`text-slate-400 transition-transform ${isOpen ? "rotate-180" : ""}`}
          />
        </button>
        
        <AnimatePresence initial={false}>
          {isOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="mt-2 space-y-1.5 overflow-hidden"
            >
              {options.map(option => {
                const isSelected = selectedValues.includes(option);
                return (
                  <button
                    key={option}
                    onClick={() => toggleMultiSelectValue(filterKey, option)}
                    className={`flex items-center gap-2 w-full text-left px-2 py-1 rounded-lg text-xs font-medium transition-colors ${
                      isSelected 
                        ? "bg-indigo-50/50 text-indigo-700 font-semibold" 
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                  >
                    <span className={`w-3.5 h-3.5 rounded flex items-center justify-center border transition-colors ${
                      isSelected 
                        ? "bg-indigo-600 border-indigo-600 text-white" 
                        : "border-slate-300 bg-white"
                    }`}>
                      {isSelected && <Check size={10} strokeWidth={3} />}
                    </span>
                    <span className="truncate">{option}</span>
                  </button>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  };

  return (
    <div id="filter-panel" className="bg-white/90 backdrop-blur-md border border-slate-200/50 rounded-2xl p-5 shadow-[0_4px_25px_rgba(99,102,241,0.02)] hover:shadow-[0_8px_30px_rgba(99,102,241,0.05)] hover:border-indigo-100/60 transition-all duration-300 h-full flex flex-col">
      <div className="flex items-center justify-between border-b border-indigo-50/50 pb-4 mb-4">
        <div className="flex items-center gap-2">
          <Filter size={16} className="text-slate-500" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 font-sans">Filter Analisis</h3>
        </div>
        <button
          onClick={onReset}
          className="flex items-center gap-1 text-[10px] font-bold text-rose-600 border border-rose-100 hover:bg-rose-50/80 px-2.5 py-1 rounded-lg transition-all cursor-pointer"
        >
          <RotateCcw size={10} />
          <span>Reset</span>
        </button>
      </div>

      {/* Search Input */}
      <div className="mb-5 bg-slate-50/50 border border-slate-100/50 p-2.5 rounded-xl">
        <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1 font-mono">
          Cari Transaksi
        </label>
        <div className="relative">
          <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={filters.searchQuery}
            onChange={handleSearchChange}
            placeholder="Cari order ID atau pembeli..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all text-slate-700"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto pr-1">
        {/* Date Section */}
        <div className="border-b border-indigo-50/50 pb-4 mb-4">
          <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-2 font-mono">
            Periode Analisis
          </label>
          <div className="grid grid-cols-2 gap-2 mb-2">
            <div>
              <span className="text-[9px] text-slate-400 block mb-0.5 font-mono font-medium">MULAI TANGGAL</span>
              <div className="relative">
                <input
                  type="date"
                  value={filters.startDate}
                  onChange={(e) => handleDateChange("startDate", e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-[11px] text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-medium"
                />
              </div>
            </div>
            <div>
              <span className="text-[9px] text-slate-400 block mb-0.5 font-mono font-medium">SAMPAI TANGGAL</span>
              <div className="relative">
                <input
                  type="date"
                  value={filters.endDate}
                  onChange={(e) => handleDateChange("endDate", e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-[11px] text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-medium"
                />
              </div>
            </div>
          </div>

          {/* Quick Presets */}
          <div className="flex flex-wrap gap-1 mt-2.5">
            <button
              onClick={() => setDatePreset("all")}
              className={`px-2 py-1 text-[10px] font-semibold rounded-lg transition-colors cursor-pointer ${
                filters.startDate === "" && filters.endDate === ""
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200 text-slate-800"
              }`}
            >
              Semua Waktu
            </button>
            <button
              onClick={() => setDatePreset("2024")}
              className={`px-2 py-1 text-[10px] font-semibold rounded-lg transition-colors cursor-pointer ${
                filters.startDate === "2024-01-01" && filters.endDate === "2024-12-31"
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200 text-slate-800"
              }`}
            >
              Tahun 2024
            </button>
            <button
              onClick={() => setDatePreset("2025")}
              className={`px-2 py-1 text-[10px] font-semibold rounded-lg transition-colors cursor-pointer ${
                filters.startDate === "2025-01-01" && filters.endDate === "2025-12-31"
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200 text-slate-800"
              }`}
            >
              Tahun 2025
            </button>
          </div>
        </div>

        {/* Years Section */}
        {renderMultiSelect("Tahun Analisis", "year", "years", availableOptions.years)}

        {/* Categories Section */}
        {renderMultiSelect("Kategori Produk", "category", "categories", availableOptions.categories)}

        {/* Channels Section */}
        {renderMultiSelect("Kanal Penjualan", "channel", "channels", availableOptions.channels)}

        {/* Cities Section */}
        {renderMultiSelect("Wilayah / Kota", "city", "cities", availableOptions.cities)}

        {/* Sales Representatives */}
        {renderMultiSelect("Sales Representative", "rep", "salesReps", availableOptions.salesReps)}

        {/* Payment Methods */}
        {renderMultiSelect("Metode Pembayaran", "payment", "paymentMethods", availableOptions.paymentMethods)}
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 text-[10px] text-slate-400 font-mono flex items-center justify-between">
        <span>Dashboard v1.0.0</span>
        <span>Local Storage Cached</span>
      </div>
    </div>
  );
}
