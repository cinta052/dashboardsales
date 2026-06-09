import { useState, useMemo } from "react";
import { SalesRecord } from "../types";
import { ArrowUpDown, ChevronLeft, ChevronRight, FileDown, Search, ArrowUp, ArrowDown } from "lucide-react";

interface Props {
  records: SalesRecord[];
}

type SortField = "date" | "total_price" | "quantity";
type SortDirection = "asc" | "desc";

// Rupiah Formatter
const formatRupiah = (val: number) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(val);
};

export default function TransactionTable({ records }: Props) {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sortField, setSortField] = useState<SortField>("date");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");

  // Handle Sort Toggle
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(prev => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection("desc");
    }
    setCurrentPage(1); // Reset to first page when changing sort
  };

  // Sort and Paginate Data
  const sortedRecords = useMemo(() => {
    const list = [...records];
    list.sort((a, b) => {
      let aVal: any = a[sortField];
      let bVal: any = b[sortField];

      if (sortField === "date") {
        aVal = new Date(a.date).getTime();
        bVal = new Date(b.date).getTime();
      }

      if (aVal < bVal) return sortDirection === "asc" ? -1 : 1;
      if (aVal > bVal) return sortDirection === "asc" ? 1 : -1;
      return 0;
    });
    return list;
  }, [records, sortField, sortDirection]);

  // Current records on page
  const paginatedRecords = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return sortedRecords.slice(startIndex, startIndex + pageSize);
  }, [sortedRecords, currentPage, pageSize]);

  const totalPages = Math.ceil(records.length / pageSize);

  // CSV Exporter
  const exportToCSV = () => {
    const headers = [
      "ID",
      "Tanggal",
      "Kanal Penjualan",
      "ID Pesanan",
      "Produk",
      "Kategori",
      "Jumlah",
      "Harga Satuan",
      "Total Harga",
      "Nama Pelanggan",
      "Kota",
      "Metode Pembayaran",
      "Sales Rep"
    ];

    const csvRows = [headers.join(",")];

    sortedRecords.forEach(r => {
      const values = [
        r.id,
        `"${r.date}"`,
        `"${r.channel}"`,
        `"${r.order_id}"`,
        `"${r.product}"`,
        `"${r.category}"`,
        r.quantity,
        r.price_per_unit,
        r.total_price,
        `"${r.customer_name}"`,
        `"${r.city}"`,
        `"${r.payment_method}"`,
        `"${r.sales_rep}"`
      ];
      csvRows.push(values.join(","));
    });

    const csvContent = "data:text/csv;charset=utf-8," + csvRows.join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    
    const timestamp = new Date().toISOString().slice(0, 10);
    link.setAttribute("download", `Data_Penjualan_Export_${timestamp}.csv`);
    document.body.appendChild(link); // Required for FF
    link.click();
    document.body.removeChild(link);
  };

  // Helper colors for Categories
  const getCategoryBadgeClass = (cat: string) => {
    switch (cat.toLowerCase()) {
      case "retail":
        return "bg-slate-100 text-slate-800 border-slate-200/50";
      case "poultry":
        return "bg-teal-50 text-teal-800 border-teal-100";
      case "feed":
        return "bg-amber-50 text-amber-800 border-amber-100";
      case "equipment":
        return "bg-indigo-50 text-indigo-800 border-indigo-100";
      case "supplement":
        return "bg-rose-50 text-rose-800 border-rose-100";
      default:
        return "bg-slate-50 text-slate-700 border-slate-100";
    }
  };

  // Helper colors for Channels
  const getChannelBadgeClass = (chan: string) => {
    if (chan.includes("Website")) return "bg-sky-50 text-sky-700 border-sky-100";
    if (chan.includes("Marketplace")) return "bg-purple-50 text-purple-700 border-purple-100";
    if (chan.includes("WhatsApp")) return "bg-emerald-50 text-emerald-700 border-emerald-100";
    if (chan.includes("Agen")) return "bg-orange-50 text-orange-700 border-orange-100";
    return "bg-slate-50 text-slate-600 border-slate-200";
  };

  return (
    <div className="bg-white/90 backdrop-blur-md border border-slate-200/50 rounded-2xl shadow-[0_4px_25px_rgba(99,102,241,0.02)] hover:shadow-[0_8px_30px_rgba(99,102,241,0.05)] hover:border-indigo-100/60 transition-all duration-300 overflow-hidden">
      
      {/* Table Header Controls */}
      <div className="px-6 py-4 border-b border-indigo-50/40 flex flex-wrap items-center justify-between gap-4 bg-slate-50/30">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-800">Daftar Transaksi Lengkap</span>
          <span className="text-[10px] bg-indigo-50 text-indigo-700 font-bold px-2.5 py-0.5 rounded-full border border-indigo-100/50">
            {records.length} Baris Tersaring
          </span>
        </div>

        <div className="flex items-center gap-3">
          {/* Page size adjustment */}
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px] font-mono">Tampilkan:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-slate-700 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all"
            >
              <option value={10}>10 Baris</option>
              <option value={20}>20 Baris</option>
              <option value={50}>50 Baris</option>
              <option value={100}>100 Baris</option>
            </select>
          </div>

          {/* Export to CSV Button */}
          <button
            onClick={exportToCSV}
            className="flex items-center gap-1.5 px-3 py-1.5 border border-indigo-200/60 bg-indigo-50/50 hover:bg-indigo-600 hover:text-white text-indigo-700 rounded-lg text-xs font-bold cursor-pointer transition-all active:scale-95"
          >
            <FileDown size={13} />
            <span>Ekspor CSV</span>
          </button>
        </div>
      </div>

      {/* Main Table Content */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[1000px]">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-100/30 text-xs font-semibold text-slate-400 font-mono">
              <th className="px-6 py-3.5 text-slate-600">ID</th>
              <th className="px-4 py-3.5 cursor-pointer text-slate-600 hover:text-slate-900 select-none" onClick={() => handleSort("date")}>
                <div className="flex items-center gap-1">
                  <span>TANGGAL</span>
                  {sortField === "date" ? (
                    sortDirection === "asc" ? <ArrowUp size={12} className="text-indigo-600" /> : <ArrowDown size={12} className="text-indigo-600" />
                  ) : <ArrowUpDown size={11} className="text-slate-300" />}
                </div>
              </th>
              <th className="px-4 py-3.5 text-slate-600">ID ORDER</th>
              <th className="px-4 py-3.5 text-slate-600">PRODUK</th>
              <th className="px-4 py-3.5 text-slate-600">KATEGORI</th>
              <th className="px-3 py-3.5 cursor-pointer text-slate-600 hover:text-slate-900 select-none text-center" onClick={() => handleSort("quantity")}>
                <div className="flex items-center justify-center gap-1">
                  <span>QTY</span>
                  {sortField === "quantity" ? (
                    sortDirection === "asc" ? <ArrowUp size={12} className="text-indigo-600" /> : <ArrowDown size={12} className="text-indigo-600" />
                  ) : <ArrowUpDown size={11} className="text-slate-300" />}
                </div>
              </th>
              <th className="px-4 py-3.5 text-right text-slate-600">HARGA UNIT</th>
              <th className="px-6 py-3.5 cursor-pointer text-slate-600 hover:text-slate-900 select-none text-right" onClick={() => handleSort("total_price")}>
                <div className="flex items-center justify-end gap-1">
                  <span>TOTAL HARGA</span>
                  {sortField === "total_price" ? (
                    sortDirection === "asc" ? <ArrowUp size={12} className="text-indigo-600" /> : <ArrowDown size={12} className="text-indigo-600" />
                  ) : <ArrowUpDown size={11} className="text-slate-300" />}
                </div>
              </th>
              <th className="px-4 py-3.5 text-slate-600">PEMBELI</th>
              <th className="px-4 py-3.5 text-slate-600">KOTA</th>
              <th className="px-4 py-3.5 text-slate-600">METODE</th>
              <th className="px-4 py-3.5 text-slate-600">KANAL</th>
              <th className="px-6 py-3.5 text-slate-600">SALES REP</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {paginatedRecords.length > 0 ? (
              paginatedRecords.map(r => (
                <tr key={`${r.id}-${r.order_id}`} className="hover:bg-slate-50/60 transition-colors">
                  <td className="px-6 py-3.5 font-semibold text-slate-400 font-mono">{r.id}</td>
                  <td className="px-4 py-3.5 text-slate-600 font-medium whitespace-nowrap">
                    {new Date(r.date).toLocaleDateString("id-ID", {
                      year: "numeric",
                      month: "short",
                      day: "numeric"
                    })}
                  </td>
                  <td className="px-4 py-3.5 font-mono text-[11px] text-slate-500 font-semibold">{r.order_id}</td>
                  <td className="px-4 py-3.5 font-semibold text-slate-800 font-sans">{r.product}</td>
                  <td className="px-4 py-3.5">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold border ${getCategoryBadgeClass(r.category)}`}>
                      {r.category}
                    </span>
                  </td>
                  <td className="px-3 py-3.5 text-center font-mono font-semibold text-slate-700">{r.quantity}</td>
                  <td className="px-4 py-3.5 text-right font-mono text-slate-600">{formatRupiah(r.price_per_unit)}</td>
                  <td className="px-6 py-3.5 text-right font-mono font-bold text-slate-900">{formatRupiah(r.total_price)}</td>
                  <td className="px-4 py-3.5 text-slate-700 font-medium">{r.customer_name}</td>
                  <td className="px-4 py-3.5 text-slate-600">{r.city}</td>
                  <td className="px-4 py-3.5 text-slate-500 font-medium font-mono text-[10px]">{r.payment_method}</td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${getChannelBadgeClass(r.channel)}`}>
                      {r.channel}
                    </span>
                  </td>
                  <td className="px-6 py-3.5 font-semibold text-slate-700">{r.sales_rep}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={13} className="px-6 py-12 text-center text-slate-400 font-medium">
                  Tidak ada transaksi yang cocok dengan filter aktif.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {totalPages > 1 && (
        <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-between bg-slate-50/50">
          <span className="text-xs text-slate-500">
            Halaman <strong className="text-slate-800">{currentPage}</strong> dari <strong className="text-slate-800">{totalPages}</strong> ({records.length} Baris Total)
          </span>

          <div className="flex gap-1.5">
            <button
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
              className="p-1.5 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:hover:bg-transparent transition-colors cursor-pointer"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              disabled={currentPage === totalPages}
              className="p-1.5 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:hover:bg-transparent transition-colors cursor-pointer"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
