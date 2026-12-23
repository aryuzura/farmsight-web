import React, { useState, useEffect, useMemo } from 'react';
import { fetchApi } from '../api';
import { PageLoader } from './fx';

const ModelPerfomance = () => {
  const [models, setModels] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [benchmark, setBenchmark] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    const loadData = async () => {
      try {
        setLoading(true);
        setError('');

        const [forecastResponse, inventoryResponse, benchmarkResponse] = await Promise.all([
          fetchApi('/api/forecast'),
          fetchApi('/api/inventory'),
          // Opsional: data lama belum punya perbandingan benchmark.
          fetchApi('/api/model/benchmark').catch(() => null),
        ]);

        if (
          !Array.isArray(forecastResponse) ||
          !Array.isArray(inventoryResponse)
        ) {
          throw new Error('Format data forecasting atau inventaris tidak valid.');
        }

        if (cancelled) return;

        const normalizeNumber = (value) => {
          if (
            value === null ||
            value === undefined ||
            value === '' ||
            typeof value === 'boolean'
          ) {
            return null;
          }

          const number = Number(value);
          return Number.isFinite(number) ? number : null;
        };

        setModels(
          forecastResponse.map((item) => ({
            kode_produk: String(
              item.kode_produk ?? item.produk ?? '-'
            ).trim().toUpperCase(),
            nama_produk: item.nama_produk ?? item.nama ?? '-',
            model_terbaik: item.model_terbaik ?? item.model ?? null,
            RMSE: normalizeNumber(item.RMSE ?? item.rmse),
            MAE: normalizeNumber(item.MAE ?? item.mae),
            MASE: normalizeNumber(item.MASE ?? item.mase),
            RMSSE: normalizeNumber(item.RMSSE ?? item.rmsse),
            Safety_Stock: normalizeNumber(
              item.Safety_Stock ?? item.safety_stock
            ),
            ROP: normalizeNumber(item.ROP ?? item.rop),
            status_produk: item.status_produk ?? null,
            tier_model: item.tier_model ?? null,
            keandalan: item.keandalan ?? null,
          }))
        );

        setInventory(inventoryResponse);
        setBenchmark(benchmarkResponse && benchmarkResponse.tersedia ? benchmarkResponse : null);
      } catch (err) {
        if (!cancelled) {
          console.error('Model Performance error:', err);
          setError(err.message || 'Gagal memuat data pemantauan model.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadData();

    return () => {
      cancelled = true;
    };
  }, []);

  const normalizeNumber = (value) => {
    if (
      value === null ||
      value === undefined ||
      value === '' ||
      typeof value === 'boolean'
    ) {
      return null;
    }

    const number = Number(value);
    return Number.isFinite(number) ? number : null;
  };

  const formatMetric = (value, digits = 2) => {
    if (value === null || value === undefined || value === '') {
      return 'Belum tersedia';
    }

    const number = Number(value);

    return Number.isFinite(number)
      ? number.toLocaleString('id-ID', {
          maximumFractionDigits: digits,
        })
      : 'Belum tersedia';
  };

  const formatNumber = (value) => {
    return Number(value ?? 0).toLocaleString('id-ID', {
      maximumFractionDigits: 2,
    });
  };

  const getCode = (item) =>
    String(item?.kode_produk ?? item?.produk ?? '')
      .trim()
      .toUpperCase();

  const getDateValue = (item) => {
    const candidates = [
      item?.tanggal_siklus_berakhir,
      item?.tanggal_barang_keluar,
      item?.tanggal_barang_masuk,
      item?.tanggal_pemesanan,
    ];

    for (const candidate of candidates) {
      if (!candidate) continue;

      const date = new Date(candidate);

      if (!Number.isNaN(date.getTime())) {
        return date.getTime();
      }
    }

    return 0;
  };

  const summary = useMemo(() => {
    const latestInventoryByProduct = new Map();

    inventory.forEach((item) => {
      const code = getCode(item);
      if (!code) return;

      const stock = normalizeNumber(item.stok_akhir ?? item.sisa_stok);
      if (stock === null) return;

      const timestamp = getDateValue(item);
      const existing = latestInventoryByProduct.get(code);

      if (!existing || timestamp >= existing.timestamp) {
        latestInventoryByProduct.set(code, {
          kode_produk: code,
          sisa_stok: stock,
          timestamp,
        });
      }
    });

    const products = models.map((item) => {
      const stockRecord = latestInventoryByProduct.get(item.kode_produk);

      return {
        ...item,
        stok_tercatat: stockRecord?.sisa_stok ?? null,
      };
    });

    const modeledCount = products.filter(
      (item) =>
        item.model_terbaik !== null &&
        String(item.model_terbaik).trim() !== ''
    ).length;

    const rmseCount = products.filter(
      (item) => item.RMSE !== null
    ).length;

    const safetyStockCount = products.filter(
      (item) => item.Safety_Stock !== null
    ).length;

    const ropCount = products.filter(
      (item) => item.ROP !== null
    ).length;

    const matchedInventoryCount = products.filter(
      (item) => item.stok_tercatat !== null
    ).length;

    const totalBarangMasuk = inventory.reduce(
      (total, item) =>
        total + (normalizeNumber(item.jumlah_produk_masuk) ?? 0),
      0
    );

    const totalDemandAktual = inventory.reduce(
      (total, item) =>
        total + (normalizeNumber(item.demand_aktual_siklus) ?? 0),
      0
    );

    const rasioPemakaianKeseluruhan =
      totalBarangMasuk > 0
        ? (totalDemandAktual / totalBarangMasuk) * 100
        : null;

    const selisihMap = new Map();
    inventory.forEach((item) => {
      const code = getCode(item);
      if (!code) return;
      const row = selisihMap.get(code) ?? { kode_produk: code, masuk: 0, demand: 0, baris: 0 };
      row.masuk += normalizeNumber(item.jumlah_produk_masuk) ?? 0;
      row.demand += normalizeNumber(item.demand_aktual_siklus) ?? 0;
      row.baris += 1;
      selisihMap.set(code, row);
    });
    const namaByCode = new Map(models.map((m) => [m.kode_produk, m.nama_produk]));
    const selisihProduk = Array.from(selisihMap.values())
      .map((row) => ({
        ...row,
        nama_produk: namaByCode.get(row.kode_produk) ?? row.kode_produk,
        selisih: row.masuk - row.demand,
        persen: row.masuk > 0 ? ((row.masuk - row.demand) / row.masuk) * 100 : null,
      }))
      .sort((a, b) => (b.persen ?? -Infinity) - (a.persen ?? -Infinity));
    const produkSelisihTinggi = selisihProduk.filter(
      (row) => row.persen !== null && row.persen > 20
    ).length;
    const produkDianalisis = selisihProduk.filter((row) => row.masuk > 0).length;

    const siklusLeadTimeNegatif = inventory.filter(
      (item) => Number(item.flag_lt_negatif) === 1
    ).length;

    const riskProducts = products.filter(
      (item) =>
        item.stok_tercatat !== null &&
        item.ROP !== null &&
        item.stok_tercatat <= item.ROP
    );

    return {
      products,
      modeledCount,
      notModeledCount: products.length - modeledCount,
      rmseCount,
      safetyStockCount,
      ropCount,
      matchedInventoryCount,
      riskProducts,
      totalBarangMasuk,
      totalDemandAktual,
      rasioPemakaianKeseluruhan,
      selisihProduk,
      produkSelisihTinggi,
      produkDianalisis,
      siklusLeadTimeNegatif,
    };
  }, [models, inventory]);

  const filteredModels = summary.products.filter((item) => {
    const query = searchTerm.trim().toLowerCase();

    return (
      String(item.kode_produk).toLowerCase().includes(query) ||
      String(item.nama_produk).toLowerCase().includes(query) ||
      String(item.model_terbaik ?? '').toLowerCase().includes(query)
    );
  });

  const cardClass =
    'rounded-xl border border-gray-200 bg-white p-5 shadow-sm';

  if (loading) {
    return (
      <PageLoader label="Memuat pemantauan model dan inventaris..." />
    );
  }

  if (error) {
    return (
      <div className="rounded-lg bg-red-50 p-6 text-red-700">
        <h2 className="font-semibold">
          Gagal memuat pemantauan model
        </h2>
        <p className="mt-1">{error}</p>

        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-3 rounded-lg border border-red-300 px-4 py-2"
        >
          Muat Ulang Halaman
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <section className="rounded-2xl bg-white p-6 shadow-sm">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">
              Pemantauan Model
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Pemantauan hasil demand forecasting, evaluasi model,
              dan parameter pengelolaan persediaan FarmSight.
            </p>
          </div>

          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
          >
            <i className="bi bi-arrow-clockwise mr-1.5" aria-hidden="true" />
            Muat Ulang Data
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-gray-200 p-4">
            <p className="text-sm text-gray-500">Total Produk</p>
            <p className="mt-2 text-3xl font-bold text-gray-800">
              {models.length}
            </p>
          </div>

          <div className="rounded-xl border border-green-200 bg-green-50 p-4">
            <p className="text-sm text-green-700">Produk dengan Model</p>
            <p className="mt-2 text-3xl font-bold text-green-800">
              {summary.modeledCount}
            </p>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
            <p className="text-sm text-amber-700">Model Belum Tersedia</p>
            <p className="mt-2 text-3xl font-bold text-amber-800">
              {summary.notModeledCount}
            </p>
          </div>
        </div>
      </section>

      {/* RINGKASAN PEMODELAN DAN INVENTARIS */}
      <section>
        <div className="mb-4">
          <h2 className="text-xl font-bold text-gray-900">
            Ringkasan Pemodelan dan Inventaris
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Ringkasan cakupan model, evaluasi, dan pemakaian persediaan
            berdasarkan data API yang tersedia.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className={cardClass}>
            <p className="text-sm text-gray-500">Model Tersedia</p>
            <p className="mt-2 text-3xl font-bold text-teal-700">
              {summary.modeledCount}
              <span className="ml-1 text-base text-gray-400">
                / {summary.products.length}
              </span>
            </p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-gray-100">
              <div
                className="h-full rounded-full bg-teal-600"
                style={{
                  width: `${
                    summary.products.length
                      ? (summary.modeledCount / summary.products.length) * 100
                      : 0
                  }%`,
                }}
              />
            </div>
          </div>

          <div className={cardClass}>
            <p className="text-sm text-gray-500">
              Produk dengan Catatan Stok
            </p>
            <p className="mt-2 text-3xl font-bold text-blue-700">
              {summary.matchedInventoryCount}
            </p>
            <p className="mt-2 text-xs text-gray-400">
              Kode produk cocok dengan data forecasting
            </p>
          </div>

          <div className={cardClass}>
            <p className="text-sm text-gray-500">
              Evaluasi RMSE Tersedia
            </p>
            <p className="mt-2 text-3xl font-bold text-purple-700">
              {summary.rmseCount}
            </p>
            <p className="mt-2 text-xs text-gray-400">
              Produk memiliki nilai RMSE
            </p>
          </div>

          <div className={cardClass}>
            <p className="text-sm text-gray-500">Total Barang Masuk</p>
            <p className="mt-2 text-3xl font-bold text-blue-700">
              {formatNumber(summary.totalBarangMasuk)}
            </p>
            <p className="mt-2 text-xs text-gray-400">
              Akumulasi jumlah pada seluruh catatan siklus
            </p>
          </div>

          <div className={cardClass}>
            <p className="text-sm text-gray-500">
              Total Permintaan Aktual
            </p>
            <p className="mt-2 text-3xl font-bold text-teal-700">
              {formatNumber(summary.totalDemandAktual)}
            </p>
            <p className="mt-2 text-xs text-gray-400">
              Akumulasi demand pada catatan siklus
            </p>
          </div>

          <div className={cardClass}>
            <p className="text-sm text-gray-500">
              Rasio Pemakaian Keseluruhan
            </p>
            <p className="mt-2 text-3xl font-bold text-purple-700">
              {summary.rasioPemakaianKeseluruhan === null
                ? 'Belum tersedia'
                : `${formatNumber(summary.rasioPemakaianKeseluruhan)}%`}
            </p>
            <p className="mt-2 text-xs text-gray-400">
              Total demand dibagi total barang masuk
            </p>
          </div>

          <div className={cardClass}>
            <p className="text-sm text-gray-500">
              Produk dengan Selisih &gt; 20%
            </p>
            <p className="mt-2 text-3xl font-bold text-amber-700">
              {summary.produkSelisihTinggi}
              <span className="ml-1 text-base text-gray-400">
                / {summary.produkDianalisis}
              </span>
            </p>
            <p className="mt-2 text-xs text-gray-400">
              Dari produk yang memiliki barang masuk
            </p>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-800">
          <p>
            <strong>Catatan interpretasi data:</strong> Selisih masuk dan
            demand belum dikurangi sisa stok, sehingga belum bisa dibaca
            sebagai kelebihan persediaan yang pasti. Total barang masuk
            dan permintaan aktual merupakan akumulasi catatan siklus,
            bukan jumlah transaksi atau pendapatan. Catatan stok terakhir
            bukan jaminan stok fisik saat ini.
          </p>
          <p className="mt-2">
            Siklus dengan lead time negatif: {summary.siklusLeadTimeNegatif}.
            Safety Stock tersedia untuk {summary.safetyStockCount} produk
            dan ROP tersedia untuk {summary.ropCount} produk.
          </p>
        </div>
      </section>

      {/* SELISIH BARANG MASUK VS DEMAND PER PRODUK */}
      <section className="rounded-2xl bg-white p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-gray-800">
          Selisih Barang Masuk vs Demand Aktual per Produk
        </h3>
        <p className="mt-1 mb-4 text-sm text-gray-500">
          Selisih = total barang masuk dikurangi total demand aktual dari data
          inventaris. Diurutkan dari persentase selisih terbesar.
        </p>

        <div className="max-h-96 overflow-auto rounded-lg border border-gray-200">
          <table className="min-w-full text-left text-sm text-gray-600">
            <thead className="sticky top-0 z-10 bg-gray-50 text-xs uppercase text-gray-700 shadow-sm">
              <tr>
                <th className="whitespace-nowrap px-5 py-3">Kode</th>
                <th className="whitespace-nowrap px-5 py-3">Nama Produk</th>
                <th className="whitespace-nowrap px-5 py-3 text-right">Barang Masuk</th>
                <th className="whitespace-nowrap px-5 py-3 text-right">Demand Aktual</th>
                <th className="whitespace-nowrap px-5 py-3 text-right">Selisih</th>
                <th className="whitespace-nowrap px-5 py-3 text-right">% Selisih</th>
              </tr>
            </thead>
            <tbody>
              {summary.selisihProduk.map((row) => (
                <tr key={row.kode_produk} className="border-b hover:bg-gray-50">
                  <td className="px-5 py-3 font-medium text-gray-900">{row.kode_produk}</td>
                  <td className="px-5 py-3 text-gray-800">{row.nama_produk}</td>
                  <td className="px-5 py-3 text-right">{formatNumber(row.masuk)}</td>
                  <td className="px-5 py-3 text-right">{formatNumber(row.demand)}</td>
                  <td className="px-5 py-3 text-right">{formatNumber(row.selisih)}</td>
                  <td
                    className={`px-5 py-3 text-right ${
                      row.persen !== null && row.persen > 20
                        ? 'font-semibold text-amber-700'
                        : ''
                    }`}
                  >
                    {row.persen === null ? '-' : `${formatNumber(row.persen)}%`}
                  </td>
                </tr>
              ))}
              {summary.selisihProduk.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-gray-500">
                    Belum ada data inventaris.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* PERBANDINGAN DENGAN BENCHMARK */}
      {benchmark && (
        <section className="rounded-2xl bg-white p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-800">
            Perbandingan dengan 5 Benchmark (Periode Test)
          </h3>
          <p className="mt-1 mb-4 text-sm text-gray-500">
            Model utama (ARIMA dan Croston/SBA) dibandingkan dengan Zero, Mean,
            SES, TSB, dan Aggregation (ADIDA) pada {benchmark.n_produk} produk
            bermodel. Benchmark hanya pembanding dan tidak ikut dipilih. MASE
            dan RMSSE di bawah 1 berarti lebih baik daripada tebakan naive.
          </p>

          <div className="max-h-96 overflow-auto rounded-lg border border-gray-200">
            <table className="min-w-full text-left text-sm text-gray-600">
              <thead className="sticky top-0 z-10 bg-gray-50 text-xs uppercase text-gray-700 shadow-sm">
                <tr>
                  <th className="whitespace-nowrap px-5 py-3">Metode</th>
                  <th className="whitespace-nowrap px-5 py-3 text-right">Rata-rata RMSE</th>
                  <th className="whitespace-nowrap px-5 py-3 text-right">Rata-rata RMSSE</th>
                  <th className="whitespace-nowrap px-5 py-3 text-right">Rata-rata MAE</th>
                  <th className="whitespace-nowrap px-5 py-3 text-right">Rata-rata MASE</th>
                  <th className="whitespace-nowrap px-5 py-3 text-right">RMSE terkecil</th>
                  <th className="whitespace-nowrap px-5 py-3 text-right">MAE terkecil</th>
                </tr>
              </thead>
              <tbody>
                {benchmark.ringkasan.map((row) => (
                  <tr key={row.metode} className={`border-b hover:bg-gray-50 ${row.utama ? 'bg-blue-50/40' : ''}`}>
                    <td className="px-5 py-3 font-medium text-gray-900">
                      {row.label}
                      {row.utama && (
                        <span className="ml-2 rounded bg-blue-100 px-1.5 py-0.5 text-xs font-semibold text-blue-700">utama</span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-right">{formatMetric(row.rata_rmse, 3)}</td>
                    <td className="px-5 py-3 text-right">{formatMetric(row.rata_rmsse, 3)}</td>
                    <td className="px-5 py-3 text-right">{formatMetric(row.rata_mae, 3)}</td>
                    <td className="px-5 py-3 text-right">{formatMetric(row.rata_mase, 3)}</td>
                    <td className="px-5 py-3 text-right">{row.n_rmse_terkecil ?? '-'} produk</td>
                    <td className="px-5 py-3 text-right">{row.n_mae_terkecil ?? '-'} produk</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="mt-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
            Zero (selalu meramal 0) terlihat unggul pada MAE dan MASE karena
            sebagian besar minggu test bernilai nol, dan MAE paling kecil bila
            ramalannya sama dengan median (di sini 0). Pada RMSE dan RMSSE,
            Zero justru paling buruk, dan ramalan 0 tidak berguna untuk
            menyiapkan stok. Karena itu RMSE dan RMSSE dipakai sebagai acuan
            akurasi utama. Selisih antar metode kecil karena data test sedikit.
          </p>
        </section>
      )}

      {/* DETAIL PEMANTAUAN MODEL */}
      <section className="rounded-2xl bg-white p-6 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-gray-800">
              Detail Pemantauan Model
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              Evaluasi model dan parameter persediaan berdasarkan data API.
            </p>
          </div>

          <span className="text-sm text-gray-500">
            {filteredModels.length} dari {models.length} produk
          </span>
        </div>

        <div className="relative mb-4">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.35-4.35" />
            </svg>
          </span>

          <input
            type="text"
            className="w-full rounded-lg border border-gray-300 bg-gray-50 p-2.5 pl-10 text-gray-900"
            placeholder="Cari kode, nama produk, atau model..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="max-h-96 overflow-auto rounded-lg border border-gray-200">
          <table className="min-w-full text-left text-sm text-gray-600">
            <thead className="sticky top-0 z-10 bg-gray-50 text-xs uppercase text-gray-700 shadow-sm">
              <tr>
                <th className="whitespace-nowrap px-5 py-3">Kode</th>
                <th className="whitespace-nowrap px-5 py-3">Nama Produk</th>
                <th className="whitespace-nowrap px-5 py-3">Model Terbaik</th>
                <th className="whitespace-nowrap px-5 py-3 text-right">RMSE</th>
                <th className="whitespace-nowrap px-5 py-3 text-right">MAE</th>
                <th className="whitespace-nowrap px-5 py-3 text-right">MASE</th>
                <th className="whitespace-nowrap px-5 py-3 text-right">RMSSE</th>
                <th className="whitespace-nowrap px-5 py-3 text-right">
                  Safety Stock
                </th>
                <th className="whitespace-nowrap px-5 py-3 text-right">
                  Reorder Point (ROP)
                </th>
                <th className="whitespace-nowrap px-5 py-3">Status Model</th>
              </tr>
            </thead>

            <tbody>
              {filteredModels.map((item, index) => (
                <tr
                  key={`${item.kode_produk}-${index}`}
                  className="border-b hover:bg-gray-50"
                >
                  <td className="px-5 py-4 font-medium text-gray-900">
                    {item.kode_produk}
                  </td>

                  <td className="px-5 py-4 text-gray-800">
                    {item.nama_produk}
                  </td>

                  <td className="px-5 py-4">
                    {item.model_terbaik ? (
                      <span className="inline-flex rounded bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-700">
                        {String(item.model_terbaik).toUpperCase()}
                      </span>
                    ) : (
                      <span className="text-gray-400">Belum tersedia</span>
                    )}
                  </td>

                  <td className="px-5 py-4 text-right">
                    {formatMetric(item.RMSE)}
                  </td>

                  <td className="px-5 py-4 text-right">
                    {formatMetric(item.MAE)}
                  </td>

                  <td className="px-5 py-4 text-right">
                    {formatMetric(item.MASE)}
                  </td>

                  <td className="px-5 py-4 text-right">
                    {formatMetric(item.RMSSE)}
                  </td>

                  <td className="px-5 py-4 text-right">
                    {formatMetric(item.Safety_Stock)}
                  </td>

                  <td className="px-5 py-4 text-right">
                    {formatMetric(item.ROP)}
                  </td>

                  <td className="px-5 py-4">
                    {item.model_terbaik ? (
                      <span className="font-medium text-green-700">
                        Tersedia
                      </span>
                    ) : item.tier_model === 'heuristik' ? (
                      <span className="font-medium text-blue-700">
                        Metode heuristik
                      </span>
                    ) : item.status_produk === 'tidak_aktif_terbaru' ? (
                      <span className="font-medium text-gray-500">
                        Tidak aktif
                      </span>
                    ) : (
                      <span className="font-medium text-amber-700">
                        Belum tersedia
                      </span>
                    )}
                  </td>
                </tr>
              ))}

              {filteredModels.length === 0 && (
                <tr>
                  <td
                    colSpan={10}
                    className="px-5 py-8 text-center text-gray-500"
                  >
                    Tidak ada data yang sesuai dengan pencarian.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <p className="mt-4 text-xs text-gray-500">
          Nilai kosong ditampilkan sebagai "Belum tersedia".
          Nilai nol tetap ditampilkan sebagai nol.
        </p>
      </section>

      <footer className="border-t border-gray-200 py-4 text-center text-xs text-gray-400">
        FarmSight · Demand Forecasting &amp; Inventory Optimization
        <br />
        Toko Farm Berkah
      </footer>
    </div>
  );
};

export default ModelPerfomance;
