# FarmSight Web

Dashboard analitik inventaris, pemantauan model forecasting, dan laboratorium prediksi berbasis React + Vite dan FastAPI.

## Arsitektur Deploy Gratis (Vercel Static API)

Seluruh endpoint `GET` pada backend membaca dataset CSV statis di `farmsight_output/csv/`. Untuk menjaga deploy tetap **100% gratis tanpa cold start dan tanpa database berbayar/pause**, hasil seluruh endpoint diekspor menjadi snapshot JSON statis ke `frontend/public/api-static/`.

- **Produksi (Vercel):** Frontend otomatis membaca `/api-static/api/...json` bila environment variable `VITE_API_URL` tidak disetel.
- **Lokal (Dev):** `frontend/src/api.js` mencoba `http://127.0.0.1:8000` lebih dulu, dan otomatis fallback ke `/api-static/...` jika server FastAPI lokal tidak sedang berjalan.

## Memperbarui Data Statis Setelah Mengubah CSV

Jika file CSV di `farmsight_output/csv/` diperbarui, jalankan ulang script exporter sebelum commit & push:

```bash
python backend/export_static_api.py
```

## Menjalankan Secara Lokal

### Backend (Opsional untuk Dev)
```bash
python -m venv .venv
# Windows: .venv\Scripts\activate | macOS/Linux: source .venv/bin/activate
pip install -r backend/requirements.txt
uvicorn backend.main:app --reload --port 8000
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

## Deploy Backend Live (Opsional via Dockerfile)

Repo ini juga menyediakan `Dockerfile` di root untuk deploy backend FastAPI ke platform container gratis/murah (Hugging Face Spaces, Render, Koyeb, atau Google Cloud Run). Setelah backend live, cukup tambahkan environment variable `VITE_API_URL=https://url-backend-anda` di pengaturan proyek Vercel.
