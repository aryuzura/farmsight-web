import React, { useState, useEffect, useMemo } from 'react';
import { fetchApi } from '../api';

const InventoryTable = () => {
  const [inventory, setInventory] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    const loadInventory = async () => {
      try {
        setLoading(true);
        setError('');

        const data = await fetchApi('/api/inventory');

        if (!cancelled) {
          console.log('Inventory API:', data);
          console.log('Contoh data inventaris:', data?.[0]);

          setInventory(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (!cancelled) {
          console.error('Inventory error:', err);
          setError(
            err.message || 'Terjadi kesalahan saat memuat inventaris.'
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadInventory();

    return () => {
      cancelled = true;
    };
  }, []);

  // Format tanggal YYYY-MM-DD tanpa menggeser hari.
  const formatDate = (value) => {
    if (!value) return '-';

    const text = String(value);
    const dateOnly = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);

    if (dateOnly) {
      return `${dateOnly[3]}/${dateOnly[2]}/${dateOnly[1]}`;
    }

    const date = new Date(value);

    return Number.isNaN(date.getTime())
      ? text
      : date.toLocaleDateString('id-ID');
  };

  // Format angka menggunakan format Indonesia.
  const formatNumber = (value) => {
    if (value === null || value === undefined || value === '') {
      return '-';
    }

    const number = Number(value);

    return Number.isFinite(number)
      ? number.toLocaleString('id-ID')
      : String(value);
  };

  // Pencarian berdasarkan kode, nama, tanggal (format tampilan), dan stok akhir.
  const filteredInventory = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    if (!query) return inventory;

    return inventory.filter((item) => {
      const searchable = [
        item.kode_produk,
        item.nama_produk,
        formatDate(item.tanggal_barang_keluar),
        formatDate(item.tanggal_pemesanan),
        formatNumber(item.stok_akhir ?? item.sisa_stok),
      ];

      return searchable.some((value) =>
        String(value ?? '').toLowerCase().includes(query)
      );
    });
  }, [inventory, searchTerm]);

  if (loading) {
    return (
      <div className="p-6 text-center text-gray-500">
        Memuat data inventaris...
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 text-red-700 bg-red-50 rounded-lg">
        <h2 className="font-semibold">
          Gagal memuat inventaris
        </h2>

        <p>{error}</p>

        <p className="text-sm mt-2">
          Periksa backend dan endpoint /api/inventory.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white p-6 rounded-lg shadow-md mb-8">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h2 className="text-xl font-semibold text-gray-700">
          Log Pergerakan Inventaris Terpadu
        </h2>

        <span className="text-sm text-gray-500">
          {filteredInventory.length} dari {inventory.length} data
        </span>
      </div>

      <p className="text-sm text-gray-500 mb-4">
        Data inventaris dari backend FarmSight.
      </p>

      {inventory.length === 0 ? (
        <p className="text-gray-500">
          Belum ada data inventaris yang tersedia.
        </p>
      ) : (
        <>
          {/* Pencarian */}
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
              placeholder="Cari ID produk, nama item, tanggal, atau stok..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="overflow-auto max-h-96 rounded-lg border border-gray-200">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50 sticky top-0 z-10">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">
                    ID Produk
                  </th>

                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">
                    Nama Item
                  </th>

                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">
                    Tanggal Barang Keluar
                  </th>

                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">
                    Tanggal Pesanan
                  </th>

                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase whitespace-nowrap">
                    Stok Akhir
                  </th>
                </tr>
              </thead>

              <tbody className="bg-white divide-y divide-gray-200">
                {filteredInventory.map((item, idx) => (
                  <tr
                    key={`${item.kode_produk ?? 'item'}-${idx}`}
                    className="hover:bg-gray-50"
                  >
                    {/* ID Produk */}
                    <td className="px-6 py-4 text-sm text-gray-900 whitespace-nowrap">
                      {item.kode_produk ?? '-'}
                    </td>

                    {/* Nama Item */}
                    <td className="px-6 py-4 text-sm font-medium text-blue-600">
                      {item.nama_produk ?? '-'}
                    </td>

                    {/* Tanggal barang keluar (tanggal barang masuk tidak lagi dicatat) */}
                    <td className="px-6 py-4 text-sm text-gray-500 whitespace-nowrap">
                      {formatDate(item.tanggal_barang_keluar)}
                    </td>

                    {/* Tanggal Pesanan */}
                    <td className="px-6 py-4 text-sm text-gray-500 whitespace-nowrap">
                      {formatDate(item.tanggal_pemesanan)}
                    </td>

                    {/* Stok akhir setelah transaksi */}
                    <td className="px-6 py-4 text-sm font-semibold text-gray-700 text-right whitespace-nowrap">
                      {formatNumber(item.stok_akhir ?? item.sisa_stok)}
                    </td>
                  </tr>
                ))}

                {filteredInventory.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-6 py-8 text-center text-sm text-gray-500"
                    >
                      Tidak ada data yang sesuai dengan pencarian.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
};

export default InventoryTable;
