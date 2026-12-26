"""Export static JSON snapshots for all read-only FastAPI endpoints."""

from __future__ import annotations

import json
import sys
from pathlib import Path

from fastapi.encoders import jsonable_encoder

REPO_ROOT = Path(__file__).resolve().parent.parent
BACKEND_DIR = REPO_ROOT / "backend"
OUTPUT_ROOT = REPO_ROOT / "frontend" / "public" / "api-static"

if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

import main  # noqa: E402


ENDPOINTS = [
    ("/api/inventory", main.get_inventory_data),
    ("/api/forecast", main.get_forecast),
    ("/api/dashboard/kpi", main.get_dashboard_kpi),
    ("/api/dashboard/tren-penjualan", main.get_dashboard_tren_penjualan),
    ("/api/dashboard/forecast-pendapatan", main.get_dashboard_forecast_pendapatan),
    ("/api/dashboard/produk", main.get_dashboard_produk),
    ("/api/dashboard/skor-operasional", main.get_dashboard_skor_operasional),
    ("/api/lab/data", main.get_lab_data),
    ("/api/model/benchmark", main.get_model_benchmark),
    ("/api/model/simulasi", main.get_model_simulasi),
]


def export_all() -> None:
    """Invoke each FastAPI GET handler and serialize strict JSON snapshots."""
    total_bytes = 0

    for route, handler in ENDPOINTS:
        payload = handler()
        encoded = jsonable_encoder(payload)
        serialized = json.dumps(
            encoded,
            ensure_ascii=False,
            allow_nan=False,
            separators=(",", ":"),
        )
        rel_path = route.lstrip("/") + ".json"
        out_path = OUTPUT_ROOT / rel_path
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(serialized, encoding="utf-8")

        size_bytes = out_path.stat().st_size
        total_bytes += size_bytes
        print(f"{out_path.relative_to(REPO_ROOT)} -> {size_bytes / 1024:.2f} KB")

    print(f"Total static API size: {total_bytes / 1024:.2f} KB ({total_bytes / (1024 * 1024):.2f} MB)")


if __name__ == "__main__":
    export_all()
