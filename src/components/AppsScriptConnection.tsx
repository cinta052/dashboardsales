import React, { useState } from "react";
import { Link2, Sparkles, CheckCircle2, AlertCircle, Copy, Check, Info, FileSpreadsheet, Eye, HelpCircle } from "lucide-react";
import { GASConnectionState } from "../types";
import { motion, AnimatePresence } from "motion/react";

interface Props {
  connection: GASConnectionState;
  onConnect: (url: string) => Promise<boolean>;
  onDisconnect: () => void;
  recordCount: number;
}

export default function AppsScriptConnection({ connection, onConnect, onDisconnect, recordCount }: Props) {
  const [urlInput, setUrlInput] = useState(connection.url);
  const [activeTab, setActiveTab] = useState<"connect" | "script">("connect");
  const [copiedCode, setCopiedCode] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) return;
    await onConnect(urlInput.trim());
  };

  const appsScriptCode = `function doGet(e) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  // Mengambil sheet bernama "Sales_Data" atau sheet pertama jika tidak ditemukan
  var sheet = ss.getSheetByName("Sales_Data") || ss.getSheets()[0];
  var data = sheet.getDataRange().getValues();
  var headers = data[0];
  var jsonArray = [];
  
  for (var i = 1; i < data.length; i++) {
    var obj = {};
    var emptyRow = true;
    
    for (var j = 0; j < headers.length; j++) {
      var header = headers[j].toString().trim().toLowerCase();
      var value = data[i][j];
      
      if (value !== "") {
        emptyRow = false;
      }
      
      // Mapping nama kolom Bahasa Inggris atau Bahasa Indonesia secara otomatis
      if (header === "id") {
        obj.id = parseInt(value) || i;
      } else if (header === "date" || header === "tanggal") {
        if (value instanceof Date) {
          obj.date = value.toISOString().split('T')[0];
        } else if (value) {
          // Format tanggal yang merupakan string / format excel/sheet standard
          try {
            var d = new Date(value);
            if (!isNaN(d.getTime())) {
              obj.date = d.toISOString().split('T')[0];
            } else {
              obj.date = value.toString();
            }
          } catch(err) {
            obj.date = value.toString();
          }
        } else {
          obj.date = "";
        }
      } else if (header === "channel" || header === "kanal") {
        obj.channel = value.toString();
      } else if (header === "order_id" || header === "id_pesanan" || header === "order id") {
        obj.order_id = value.toString();
      } else if (header === "product" || header === "produk") {
        obj.product = value.toString();
      } else if (header === "category" || header === "kategori") {
        obj.category = value.toString();
      } else if (header === "quantity" || header === "jumlah" || header === "qty") {
        obj.quantity = Number(value) || 0;
      } else if (header === "price_per_unit" || header === "harga_satuan" || header === "harga" || header === "price per unit") {
        obj.price_per_unit = Number(value) || 0;
      } else if (header === "total_price" || header === "total" || header === "total_harga" || header === "total price") {
        obj.total_price = Number(value) || 0;
      } else if (header === "customer_name" || header === "nama_pelanggan" || header === "pelanggan" || header === "customer name") {
        obj.customer_name = value.toString();
      } else if (header === "city" || header === "kota") {
        obj.city = value.toString();
      } else if (header === "payment_method" || header === "metode_pembayaran" || header === "pembayaran" || header === "payment method") {
        obj.payment_method = value.toString();
      } else if (header === "sales_rep" || header === "sales" || header === "sales rep") {
        obj.sales_rep = value.toString();
      } else if (header !== "") {
        // Kolom custom lainnya
        var formattedHeader = header.replace(/\\s+/g, '_');
        obj[formattedHeader] = value;
      }
    }
    
    // Auto-hitung Total Harga jika kosong
    if ((!obj.total_price || obj.total_price === 0) && obj.price_per_unit && obj.quantity) {
      obj.total_price = obj.price_per_unit * obj.quantity;
    }
    
    if (!emptyRow && obj.date) {
      jsonArray.push(obj);
    }
  }
  
  return ContentService.createTextOutput(JSON.stringify({
    status: "success",
    count: jsonArray.length,
    data: jsonArray
  }))
  .setMimeType(ContentService.MimeType.JSON);
}`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(appsScriptCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <div id="connection-card" className="bg-white/80 backdrop-blur-md border border-slate-200/50 rounded-2xl shadow-[0_4px_25px_rgba(99,102,241,0.02)] hover:shadow-[0_8px_30px_rgba(99,102,241,0.05)] hover:border-indigo-100/80 transition-all duration-300 overflow-hidden mb-6">
      {/* Top Banner Status */}
      <div className={`px-6 py-3 border-b flex flex-wrap items-center justify-between gap-3 ${
        connection.isConnected ? "bg-teal-50/50 border-teal-100/50" : "bg-amber-50/30 border-amber-100/50"
      }`}>
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${connection.isConnected ? "bg-teal-500 animate-pulse" : "bg-amber-400"}`} />
          <span className="text-[10px] font-bold uppercase tracking-wider font-mono text-slate-500">
            Sumber Data: <span className={connection.isConnected ? "text-teal-700" : "text-amber-700"}>{connection.isConnected ? "LIVE (Google Sheet)" : "DEMO DATA (Offline)"}</span>
          </span>
        </div>
        <div className="flex items-center gap-4 text-xs text-slate-500">
          {connection.lastSynced && (
            <span>Disinkronkan: <strong className="text-slate-700">{connection.lastSynced}</strong></span>
          )}
          <span>Jumlah Baris: <strong className="text-slate-700">{recordCount}</strong></span>
          <button 
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex items-center gap-1 font-medium text-indigo-600 hover:text-indigo-800 transition-colors"
          >
            <HelpCircle size={14} />
            {isExpanded ? "Sembunyikan Panduan" : "Cara Hubungkan Sheet?"}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="border-b border-slate-100 text-slate-600 overflow-hidden"
          >
            <div className="p-6 bg-slate-50/50">
              <div className="flex border-b border-slate-200 mb-4">
                <button
                  type="button"
                  onClick={() => setActiveTab("connect")}
                  className={`pb-2 px-4 text-sm font-medium transition-colors relative ${
                    activeTab === "connect" ? "text-indigo-600" : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Hubungkan Google Sheet
                  {activeTab === "connect" && (
                    <motion.div layoutId="conn-tab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-600" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("script")}
                  className={`pb-2 px-4 text-sm font-medium transition-colors relative ${
                    activeTab === "script" ? "text-indigo-600" : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Salin Kode Apps Script
                  {activeTab === "script" && (
                    <motion.div layoutId="conn-tab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-600" />
                  )}
                </button>
              </div>

              {activeTab === "connect" ? (
                <div className="space-y-4">
                  <div className="flex gap-3 leading-relaxed">
                    <div className="shrink-0 w-6 h-6 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center text-xs font-semibold text-indigo-600">1</div>
                    <p className="text-sm">
                      Pastikan Google Sheet Anda memiliki kolom-kolom berikut: <code className="bg-slate-100 px-1 py-0.5 rounded text-indigo-600 border border-slate-200/60 font-mono text-xs">id, date (tanggal), channel, order_id, product, category, quantity, price_per_unit, total_price, customer_name, city, payment_method, sales_rep</code>.
                    </p>
                  </div>
                  <div className="flex gap-3 leading-relaxed">
                    <div className="shrink-0 w-6 h-6 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center text-xs font-semibold text-indigo-600">2</div>
                    <p className="text-sm">
                      Dapatkan tautan Web App Anda setelah menerapkan kode App Script di menu <strong>Ekstensi &gt; Apps Script</strong> dari Google Sheet Anda (lihat tab sebelah).
                    </p>
                  </div>
                  <div className="flex gap-3 leading-relaxed">
                    <div className="shrink-0 w-6 h-6 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center text-xs font-semibold text-indigo-600">3</div>
                    <p className="text-sm">
                      Tempel URL Web App tersebut pada formulir di bawah, lalu klik <strong>Terapkan & Hubungkan</strong>. Data Anda akan langsung disinkronkan ke dashboard ini!
                    </p>
                  </div>

                  {/* Form to connect */}
                  <form onSubmit={handleConnect} className="mt-4 pt-2 border-t border-slate-100 flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1">
                      <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                      <input
                        type="url"
                        placeholder="Tempel URL Aplikasi Web Google Apps Script disini..."
                        value={urlInput}
                        onChange={(e) => setUrlInput(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm transition-shadow shadow-sm"
                      />
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        disabled={connection.isLoading}
                        className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-400 text-white font-medium text-sm rounded-xl transition-all flex items-center justify-center gap-2 shadow-sm shrink-0"
                      >
                        {connection.isLoading ? (
                          <>
                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            <span>Menghubungkan...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles size={16} />
                            <span>Terapkan & Hubungkan</span>
                          </>
                        )}
                      </button>
                      
                      {connection.isConnected && (
                        <button
                          type="button"
                          onClick={onDisconnect}
                          className="px-4 py-2.5 border border-red-200 text-red-600 hover:bg-red-50 font-medium text-sm rounded-xl transition-all shrink-0"
                        >
                          Putuskan
                        </button>
                      )}
                    </div>
                  </form>

                  {connection.error && (
                    <div className="p-3 bg-red-50 border border-red-100 rounded-xl flex items-start gap-2.5 text-xs text-red-700 mt-2">
                      <AlertCircle className="shrink-0 mt-0.5" size={15} />
                      <div>
                        {connection.error}
                        <div className="mt-1 font-semibold">TIPS: Pastikan Anda memilih opsi akses "Siapa saja (Anyone)" saat melakukan deployment Google Apps Script.</div>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-slate-800">Ikuti langkah-langkah di bawah untuk menyalin kode ke Google Apps Script:</p>
                    <button
                      onClick={copyToClipboard}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-xs"
                    >
                      {copiedCode ? (
                        <>
                          <Check size={14} className="text-teal-600" />
                          <span className="text-teal-600">Tersalin!</span>
                        </>
                      ) : (
                        <>
                          <Copy size={14} />
                          <span>Salin Kode</span>
                        </>
                      )}
                    </button>
                  </div>
                  
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="space-y-2 text-xs leading-relaxed">
                      <p><strong>Langkah Penerapan:</strong></p>
                      <ol className="list-decimal pl-4 space-y-1.5 text-slate-600">
                        <li>Buka Google Sheet Anda. Buat lembar kerja baru atau siapkan sheet data penjualan Anda.</li>
                        <li>Pastikan baris pertama berisi header kolom (misal: <code className="bg-slate-100 px-1 py-0.2 rounded font-mono text-[10px]">Date, Channel, Product, Quantity, Total Price</code> dsb).</li>
                        <li>Klik menu **Ekstensi** kemudian pilih **Apps Script**.</li>
                        <li>Hapus semua kode bawaan yang ada di editor, lalu tempel kode di samping.</li>
                        <li>Di sudut kanan atas, klik tombol **Terapkan** &gt; **Penerapan baru** (Deploy &gt; New Deployment).</li>
                        <li>Masukkan deskripsi (opsional), pada bagian **Tipe**, pilih **Aplikasi Web** (Web App).</li>
                        <li>Ubah izin **Siapa yang memiliki akses** menjadi **Siapa saja** (Anyone) &mdash; <em>Sangat Penting agar web-dashboard ini dapat membaca datanya</em>.</li>
                        <li>Klik **Terapkan (Deploy)**, setujui otorisasi jika diminta oleh Google.</li>
                        <li>Salin **URL Aplikasi Web (Web App)** yang dihasilkan dan tempel di formulir koneksi.</li>
                      </ol>
                    </div>

                    <div className="relative">
                      <pre className="max-h-[250px] overflow-y-auto text-[11px] font-mono p-3 bg-slate-900 text-slate-200 rounded-xl border border-slate-800 w-full select-all">
                        {appsScriptCode}
                      </pre>
                      <div className="absolute top-2 right-2 flex items-center gap-1 bg-slate-900/80 px-2 py-0.5 rounded text-[9px] text-slate-400 font-mono">
                        Apps Script
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Connection Indicator Bar when Collapsed */}
      {!isExpanded && (
        <div className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-xl flex items-center justify-center ${connection.isConnected ? "bg-teal-50 text-teal-600" : "bg-slate-100 text-slate-400"}`}>
              {connection.isConnected ? <FileSpreadsheet size={20} /> : <FileSpreadsheet size={20} />}
            </div>
            <div>
              <h4 className="text-sm font-semibold text-slate-800">
                {connection.isConnected ? "Tersambung ke Google Sheet" : "Ingin menghubungkan Google Sheet asli?"}
              </h4>
              <p className="text-xs text-slate-500">
                {connection.isConnected 
                  ? "Menggunakan data penjualan live yang diambil secara real-time" 
                  : "Saat ini menampilkan data simulasi dari gambar referensi"}
              </p>
            </div>
          </div>
          <div>
            <button
              onClick={() => setIsExpanded(true)}
              className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-indigo-600 border border-indigo-100 hover:bg-indigo-50 hover:border-indigo-200 rounded-xl transition-all"
            >
              <Eye size={14} />
              {connection.isConnected ? "Ubah / Kelola Koneksi" : "Hubungkan Google Sheet"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
