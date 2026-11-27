import { Children, useCallback, useEffect, useRef, useState } from 'react';

// Efek visual bersama: splash screen, latar animasi, loader halaman, dan carousel auto-swipe.
// Semua animasi memakai CSS di index.css dan otomatis berhenti bila pengguna memilih
// "reduce motion" di sistem operasinya.

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// ---------- Splash screen: mini-game "tanam tanaman" ----------
// Hanya hiburan selama aplikasi dimuat, tidak pernah menghalangi:
// - Ketuk area pot untuk menanam lalu menyiram sampai tanaman siap panen.
// - Klik di luar kartu game, tombol "Lewati", atau tombol Esc langsung menutup splash.
// - Tanpa interaksi selama IDLE_MS, splash menutup sendiri.
// - Hanya muncul sekali per tab (sessionStorage); muat ulang di tab yang sama tidak mengulang game.
const PLANT_STAGES = [
  { icon: '', color: '', size: 0, label: 'Tanah siap', hint: 'Ketuk tanah untuk menanam benih' },
  { icon: 'bi-egg-fill', color: '#a16207', size: 26, label: 'Benih ditanam', hint: 'Ketuk untuk menyiram' },
  { icon: 'bi-tree', color: '#86efac', size: 46, label: 'Tunas muncul', hint: 'Siram lagi supaya tumbuh' },
  { icon: 'bi-tree-fill', color: '#4ade80', size: 64, label: 'Daun bertambah', hint: 'Sedikit lagi…' },
  { icon: 'bi-flower3', color: '#f9a8d4', size: 70, label: 'Mulai berbunga', hint: 'Siram sekali lagi untuk panen' },
  { icon: 'bi-flower1', color: '#fde047', size: 86, label: 'Siap panen!', hint: 'Panen berhasil! Membuka FarmSight…' },
]
const WATER_PER_STAGE = 2; // jumlah siraman untuk naik satu tahap
const IDLE_MS = 7000;
const SPLASH_KEY = 'farmsight-splash-seen';

const splashSeen = () => {
  try {
    return sessionStorage.getItem(SPLASH_KEY) === '1';
  } catch {
    return false;
  }
};

export function SplashScreen() {
  const [phase, setPhase] = useState(() => (splashSeen() ? 'done' : 'show')); // show -> leave -> done
  const [stage, setStage] = useState(0);
  const [water, setWater] = useState(0);
  const [played, setPlayed] = useState(false);
  const [drops, setDrops] = useState([]);
  const [burst, setBurst] = useState(0);
  const dropId = useRef(0);
  const last = PLANT_STAGES.length - 1;

  const close = useCallback(() => {
    setPhase((p) => (p === 'show' ? 'leave' : p));
    try {
      sessionStorage.setItem(SPLASH_KEY, '1');
    } catch {
      /* sessionStorage tidak tersedia: abaikan */
    }
  }, []);

  // Setelah animasi keluar selesai, lepas dari DOM.
  useEffect(() => {
    if (phase !== 'leave') return undefined;
    const t = setTimeout(() => setPhase('done'), 600);
    return () => clearTimeout(t);
  }, [phase]);

  // Tanpa interaksi: tutup otomatis. Sudah bermain: biarkan sampai panen atau dilewati.
  useEffect(() => {
    if (phase !== 'show' || played) return undefined;
    const t = setTimeout(close, prefersReducedMotion() ? 2500 : IDLE_MS);
    return () => clearTimeout(t);
  }, [phase, played, close]);

  // Panen: tunjukkan sebentar lalu masuk ke aplikasi.
  useEffect(() => {
    if (stage !== last) return undefined;
    const t = setTimeout(close, 1600);
    return () => clearTimeout(t);
  }, [stage, last, close]);

  // Esc = lewati.
  useEffect(() => {
    if (phase !== 'show') return undefined;
    const onKey = (e) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, close]);

  if (phase === 'done') return null;

  const tap = (e) => {
    e.stopPropagation();
    if (stage === last) return;
    setPlayed(true);
    if (stage === 0) {
      setStage(1);
      setBurst((b) => b + 1);
      return;
    }
    // Tetes air jatuh di posisi ketukan.
    const rect = e.currentTarget.getBoundingClientRect();
    const id = (dropId.current += 1);
    const x = e.clientX ? e.clientX - rect.left : rect.width / 2;
    setDrops((d) => [...d.slice(-5), { id, x }]);
    setTimeout(() => setDrops((d) => d.filter((r) => r.id !== id)), 700);

    const w = water + 1;
    if (w >= WATER_PER_STAGE) {
      setWater(0);
      setStage((s) => Math.min(last, s + 1));
      setBurst((b) => b + 1);
    } else {
      setWater(w);
    }
  };

  const totalSteps = 1 + (last - 1) * WATER_PER_STAGE;
  const doneSteps = stage === 0 ? 0 : 1 + (stage - 1) * WATER_PER_STAGE + water;
  const pct = Math.round((doneSteps / totalSteps) * 100);
  const s = PLANT_STAGES[stage];

  return (
    <div
      className={`fs-splash ${phase === 'leave' ? 'fs-splash-leave' : ''}`}
      onClick={close}
      role="dialog"
      aria-modal="true"
      aria-label="Memuat FarmSight. Mini-game tanam tanaman, bisa dilewati."
    >
      <div className="fs-splash-glow" aria-hidden="true" />

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          close();
        }}
        className="absolute right-5 top-5 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
      >
        Lewati <i className="bi bi-chevron-right" aria-hidden="true" />
      </button>

      <div className="relative flex w-full max-w-sm flex-col items-center px-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2">
          <img src="/logo.png" alt="" className="h-9 w-9 object-contain" />
          <p className="text-2xl font-extrabold tracking-tight text-white">FarmSight</p>
        </div>
        <p className="mt-1 text-center text-sm text-teal-100/80">Sambil menunggu data dimuat, tanam satu tanaman dulu yuk</p>

        {/* Area game: ketukan di sini menanam/menyiram, tidak menutup splash */}
        <button
          type="button"
          onClick={tap}
          aria-label={s.hint}
          className="fs-garden mt-6"
          disabled={stage === last}
        >
          <i className="bi bi-sun-fill fs-sun" aria-hidden="true" />
          {drops.map((d) => (
            <i key={d.id} className="bi bi-droplet-fill fs-drop" style={{ left: d.x }} aria-hidden="true" />
          ))}
          {s.icon && (
            <i
              key={stage}
              className={`bi ${s.icon} fs-plant ${stage === last ? 'fs-plant-final' : ''}`}
              style={{ color: s.color, fontSize: s.size }}
              aria-hidden="true"
            />
          )}
          {burst > 0 && (
            <i key={`b${burst}`} className="bi bi-stars fs-sparkle" aria-hidden="true" />
          )}
          <span className="fs-soil" aria-hidden="true" />
          <span className="fs-pot" aria-hidden="true" />
        </button>

        <p className="mt-4 text-base font-bold text-white" aria-live="polite">{s.label}</p>
        <p className="mt-0.5 text-sm text-teal-100/85">{s.hint}</p>

        <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-white/15" aria-hidden="true">
          <span
            className="block h-full rounded-full bg-gradient-to-r from-teal-300 via-emerald-300 to-amber-200 transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className="mt-2 text-xs text-teal-100/70">Pertumbuhan {pct}%</p>
      </div>

      <p className="absolute bottom-6 px-4 text-center text-xs text-teal-100/60">
        Klik di luar kotak, tekan Esc, atau pilih Lewati untuk langsung masuk
      </p>
    </div>
  );
}

// ---------- Latar animasi: blob gradien yang bergerak pelan + grid titik ----------
export function AnimatedBackground() {
  return (
    <div className="fs-bg" aria-hidden="true">
      <span className="fs-blob fs-blob-a" />
      <span className="fs-blob fs-blob-b" />
      <span className="fs-blob fs-blob-c" />
      <span className="fs-grid" />
    </div>
  );
}

// ---------- Loader halaman: spinner + kerangka (skeleton) berkilau ----------
export function PageLoader({ label = 'Memuat data…', cards = 3 }) {
  return (
    <div className="fs-page-enter space-y-6 py-4" role="status" aria-live="polite">
      <div className="flex items-center gap-3">
        <span className="fs-spinner" aria-hidden="true" />
        <p className="font-medium text-slate-600">{label}</p>
      </div>
      <div className="fs-skeleton h-24 rounded-3xl" />
      <div className="grid gap-4 sm:grid-cols-3">
        {Array.from({ length: cards }).map((_, i) => (
          <div key={i} className="fs-skeleton h-28 rounded-2xl" style={{ animationDelay: `${i * 120}ms` }} />
        ))}
      </div>
      <div className="fs-skeleton h-72 rounded-2xl" />
    </div>
  );
}

// ---------- Carousel auto-swipe ----------
// - Bergeser otomatis tiap `interval` ms, berhenti saat disorot kursor/fokus.
// - Bisa digeser dengan sentuhan/drag, tombol panah, titik navigasi, dan keyboard.
export function Carousel({ children, interval = 5000, label = 'Carousel', className = '' }) {
  const slides = Children.toArray(children);
  const n = slides.length;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [progressKey, setProgressKey] = useState(0);
  const drag = useRef(null);

  const go = useCallback(
    (i) => {
      if (!n) return;
      setIndex(((i % n) + n) % n);
      setProgressKey((k) => k + 1);
    },
    [n],
  );

  useEffect(() => {
    if (paused || n < 2 || prefersReducedMotion()) return undefined;
    const t = setTimeout(() => go(index + 1), interval);
    return () => clearTimeout(t);
  }, [index, paused, n, interval, go, progressKey]);

  if (!n) return null;

  const onPointerDown = (e) => {
    drag.current = { x: e.clientX, dx: 0 };
  };
  const onPointerMove = (e) => {
    if (drag.current) drag.current.dx = e.clientX - drag.current.x;
  };
  const onPointerUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (d.dx < -40) go(index + 1);
    else if (d.dx > 40) go(index - 1);
  };

  return (
    <div
      className={`fs-carousel group relative ${className}`}
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(index + 1);
        if (e.key === 'ArrowLeft') go(index - 1);
      }}
    >
      <div
        className="overflow-hidden rounded-3xl touch-pan-y select-none"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
      >
        <div
          className="flex transition-transform duration-700 ease-[cubic-bezier(.22,1,.36,1)]"
          style={{ transform: `translateX(-${index * 100}%)` }}
        >
          {slides.map((s, i) => (
            <div
              key={i}
              className="w-full shrink-0"
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} dari ${n}`}
              aria-hidden={i !== index}
            >
              {s}
            </div>
          ))}
        </div>
      </div>

      {n > 1 && (
        <>
          <button
            type="button"
            onClick={() => go(index - 1)}
            aria-label="Slide sebelumnya"
            className="fs-carousel-arrow left-3"
          >
            <i className="bi bi-chevron-left" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => go(index + 1)}
            aria-label="Slide berikutnya"
            className="fs-carousel-arrow right-3"
          >
            <i className="bi bi-chevron-right" aria-hidden="true" />
          </button>
          <div className="mt-3 flex items-center justify-center gap-2">
            {slides.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => go(i)}
                aria-label={`Ke slide ${i + 1}`}
                aria-current={i === index}
                className={`fs-dot ${i === index ? 'fs-dot-active' : ''}`}
              >
                {i === index && (
                  <span
                    key={progressKey}
                    className="fs-dot-fill"
                    style={{ animationDuration: `${interval}ms`, animationPlayState: paused ? 'paused' : 'running' }}
                  />
                )}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ---------- Marquee strip: pita teks berjalan tanpa henti ----------
// Isi digandakan supaya putaran mulus. Berhenti saat disorot kursor.
export function Marquee({ items = [], label = 'Info berjalan', speed = 40 }) {
  if (!items.length) return null;
  const row = (hidden) => (
    <ul className="fs-marquee-row" aria-hidden={hidden || undefined}>
      {items.map((it, i) => (
        <li key={i} className="fs-marquee-item">
          <i className={`bi ${it.icon}`} aria-hidden="true" />
          <span>{it.text}</span>
          <i className="bi bi-dot fs-marquee-sep" aria-hidden="true" />
        </li>
      ))}
    </ul>
  );
  return (
    <div className="fs-marquee" role="marquee" aria-label={label}>
      <div className="fs-marquee-track" style={{ animationDuration: `${Math.max(12, items.length * (240 / speed) * 2)}s` }}>
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}
