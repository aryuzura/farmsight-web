import React, { useEffect, useState } from 'react';
import Dashboard from './components/Dashboard';
import ModelPerformance from './components/ModelPerformance';
import InventoryTable from './components/InventoryTable';
import LaboratoriumPrediksi from './components/LaboratoriumPrediksi';
import { AnimatedBackground, SplashScreen } from './components/fx';

// Menu navbar. `id` dipakai sebagai activeTab.
const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'data', label: 'Data Inventaris' },
  { id: 'mlops', label: 'Pemantauan Model' },
  { id: 'lab', label: 'Laboratorium Prediksi' },
];

const NAV_FONT = {
  fontFamily:
    "'Barlow Semi Condensed', 'Arial Narrow', ui-sans-serif, system-ui, sans-serif",
};

const BrandIcon = () => (
  <img
    src="/logo.png"
    alt="Logo FarmSight"
    className="h-10 w-10 shrink-0 object-contain"
  />
);

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [menuOpen, setMenuOpen] = useState(false);
  const activeLabel = NAV_ITEMS.find((item) => item.id === activeTab)?.label;

  // Font navbar dimuat sekali dari Google Fonts.
  useEffect(() => {
    const id = 'farmsight-nav-font';
    if (document.getElementById(id)) return;

    const link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    link.href =
      'https://fonts.googleapis.com/css2?family=Barlow+Semi+Condensed:wght@400;500;600&display=swap';
    document.head.appendChild(link);
  }, []);

  // Tombol Esc menutup menu; menu juga tertutup sendiri bila layar dilebarkan ke >= 1024px.
  useEffect(() => {
    if (!menuOpen) return undefined;

    const onKey = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    const wide = window.matchMedia('(min-width: 1024px)');
    const onWide = () => {
      if (wide.matches) setMenuOpen(false);
    };

    window.addEventListener('keydown', onKey);
    wide.addEventListener('change', onWide);
    return () => {
      window.removeEventListener('keydown', onKey);
      wide.removeEventListener('change', onWide);
    };
  }, [menuOpen]);

  const changeTab = (id) => {
    setActiveTab(id);
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="relative min-h-screen font-sans text-gray-900">
      <SplashScreen />
      <AnimatedBackground />

      {/* NAVBAR: tetap di atas saat halaman di-scroll */}
      <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-6 sm:pt-4">
        <nav
          aria-label="Navigasi utama"
          style={NAV_FONT}
          className="mx-auto flex max-w-[1500px] items-center justify-between gap-3 rounded-full border border-gray-200 bg-white/70 px-4 py-2.5 shadow-[0_8px_30px_rgba(15,23,42,0.08)] backdrop-blur-xl backdrop-saturate-150 sm:px-8"
        >
          {/* Kiri: logo dan nama */}
          <button
            type="button"
            onClick={() => changeTab('dashboard')}
            className="flex shrink-0 items-center gap-3 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            aria-label="FarmSight, ke Dashboard"
          >
            <BrandIcon />
            <span className="hidden text-2xl font-semibold tracking-tight text-slate-900 sm:block">
              FarmSight
            </span>
          </button>

          {/* Tengah: menu (layar lebar, >= 1024px) */}
          <div className="hidden min-w-0 items-center gap-6 lg:flex xl:gap-10">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => changeTab(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative shrink-0 whitespace-nowrap py-2 text-lg transition-colors focus:outline-none focus-visible:text-blue-700 ${
                    active
                      ? 'font-semibold text-slate-900'
                      : 'font-normal text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                  <span
                    aria-hidden="true"
                    className={`absolute bottom-0 left-1/2 h-0.5 -translate-x-1/2 rounded-full bg-gradient-to-r from-teal-500 to-blue-600 transition-all duration-300 ${
                      active ? 'w-full opacity-100' : 'w-0 opacity-0'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {/* Layar kecil (< 1024px): nama menu aktif di tengah */}
          <span className="min-w-0 flex-1 truncate text-center text-lg font-semibold text-slate-900 lg:hidden">
            {activeLabel}
          </span>

          {/* Kanan: akun / toko, lalu tombol menu di layar kecil */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-sm font-semibold text-white sm:h-11 sm:w-11"
              aria-hidden="true"
            >
              TFB
            </div>
            <span className="hidden text-lg font-semibold text-slate-900 xl:block">
              Toko Farm Berkah
            </span>
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-expanded={menuOpen}
              aria-controls="menu-mobile"
              aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'}
              className="flex h-10 w-10 items-center justify-center rounded-full text-2xl text-slate-700 transition-colors hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 lg:hidden"
            >
              <i className={`bi ${menuOpen ? 'bi-x-lg' : 'bi-list'}`} aria-hidden="true" />
            </button>
          </div>
        </nav>

        {/* Menu tarik-turun untuk HP dan tablet */}
        {menuOpen && (
          <div
            id="menu-mobile"
            style={NAV_FONT}
            className="mx-auto mt-2 max-w-[1500px] overflow-hidden rounded-3xl border border-gray-200 bg-white/90 p-2 shadow-[0_8px_30px_rgba(15,23,42,0.12)] backdrop-blur-xl lg:hidden"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => changeTab(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex w-full items-center justify-between rounded-2xl px-4 py-3 text-left text-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                    active
                      ? 'bg-teal-50 font-semibold text-teal-800'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                  {active && <i className="bi bi-check2 text-xl" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        )}
      </header>

      {/* Latar gelap tipis saat menu terbuka; ketuk untuk menutup */}
      {menuOpen && (
        <button
          type="button"
          aria-label="Tutup menu"
          onClick={() => setMenuOpen(false)}
          className="fixed inset-0 z-40 bg-slate-900/10 lg:hidden"
        />
      )}

      {/* pt-28: ruang agar konten tidak tertutup navbar yang fixed */}
      {/* key = activeTab: setiap pindah menu, konten masuk dengan animasi */}
      <main key={activeTab} className="fs-page-enter relative z-10 mx-auto max-w-7xl px-3 pb-8 pt-24 sm:px-4 sm:pt-28">
        {activeTab === 'dashboard' && <Dashboard />}
        {activeTab === 'data' && <InventoryTable />}
        {activeTab === 'mlops' && <ModelPerformance />}
        {activeTab === 'lab' && <LaboratoriumPrediksi />}
      </main>
    </div>
  );
}

export default App;
