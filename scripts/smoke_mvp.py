#!/usr/bin/env python3

from __future__ import annotations

import json
import os
import sys
import urllib.error
import urllib.request
from dataclasses import dataclass
from pathlib import Path
from typing import Any


@dataclass(frozen=True)
class Backend:
    name: str
    base_url: str
    health_path: str

    @property
    def health_url(self) -> str:
        return f"{self.base_url.rstrip('/')}/{self.health_path.lstrip('/')}"


def main() -> None:
    repo_root = Path(__file__).resolve().parents[1]
    config = load_config(repo_root / "config.json", repo_root / "config.example.json")

    frontend_url = os.environ.get("TRIBU_FRONTEND_URL", config["frontendUrl"])
    allowed_origin = os.environ.get("TRIBU_ALLOWED_ORIGIN", frontend_url)
    backends = [
        Backend(
            name=f"Squad {backend.get('squad', index + 1)} — {backend.get('module', backend.get('id', 'módulo'))}",
            base_url=os.environ.get(
                f"TRIBU_BACKEND_SQUAD_{backend.get('squad', index + 1)}_URL",
                os.environ.get(f"TRIBU_BACKEND_{index + 1}_URL", backend["baseUrl"]),
            ),
            health_path=backend.get("healthPath", "/api/health"),
        )
        for index, backend in enumerate(config["backends"])
    ]

    smoke_frontend(frontend_url)
    for backend in backends:
        smoke_backend(backend, allowed_origin=allowed_origin)

    print("Diagnóstico de disponibilidad: OK")


def load_config(primary: Path, fallback: Path) -> dict[str, Any]:
    for path in (primary, fallback):
        if path.is_file():
            return validate_config(json.loads(path.read_text(encoding="utf-8")))
    raise SystemExit(f"Falta el archivo de configuración: {primary} o {fallback}")


def validate_config(payload: dict[str, Any]) -> dict[str, Any]:
    if payload.get("schemaVersion") != 1 or "tribu" not in payload or "frontendUrl" not in payload:
        raise SystemExit("La configuración debe definir schemaVersion, tribu y frontendUrl")
    if "backends" not in payload or not isinstance(payload["backends"], list) or not payload["backends"]:
        raise SystemExit("La configuración debe incluir al menos un backend")
    return payload


def smoke_frontend(frontend_url: str) -> None:
    status, body, _headers = request(frontend_url)
    if status != 200:
        raise SystemExit(f"El frontend respondió {status} en {frontend_url}")
    required_selectors = ("data-testid=\"nav-inicio\"", "data-testid=\"iniciar-recorrido\"")
    missing = [selector for selector in required_selectors if selector not in body]
    if missing:
        raise SystemExit(f"La página no expone los controles esperados: {', '.join(missing)}")


def smoke_backend(backend: Backend, *, allowed_origin: str) -> None:
    status, body, headers = request(backend.health_url, origin=allowed_origin)
    if status != 200:
        raise SystemExit(f"{backend.name} respondió {status} en {backend.health_url}")

    try:
        parsed = json.loads(body)
    except json.JSONDecodeError as exc:
        raise SystemExit(f"El health de {backend.name} no es JSON válido: {exc}") from exc

    if not isinstance(parsed, dict):
        raise SystemExit(f"El health de {backend.name} debe devolver un objeto JSON")

    # Header estándar: Access-Control-Allow-Origin.
    cors = headers.get("access-control-allow-origin")
    if cors not in {allowed_origin, "*"}:
        raise SystemExit(f"CORS de {backend.name} no permite el origen {allowed_origin!r}: {cors!r}")


def request(url: str, *, origin: str | None = None) -> tuple[int, str, dict[str, str]]:
    req = urllib.request.Request(url, headers={"Accept": "application/json, text/html;q=0.9"})
    if origin:
        req.add_header("Origin", origin)

    try:
        with urllib.request.urlopen(req, timeout=8) as response:
            body = response.read().decode("utf-8", errors="replace")
            headers = {key.lower(): value for key, value in response.headers.items()}
            return response.status, body, headers
    except urllib.error.HTTPError as exc:
        body = exc.read().decode("utf-8", errors="replace")
        headers = {key.lower(): value for key, value in exc.headers.items()}
        return exc.code, body, headers
    except urllib.error.URLError as exc:
        raise SystemExit(f"No se pudo conectar con {url}: {exc.reason}") from exc


if __name__ == "__main__":
    main()
