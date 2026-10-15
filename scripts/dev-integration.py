#!/usr/bin/env python3

from __future__ import annotations

import json
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
PORT = int(os.environ.get("PORT", "4174"))
BASE_URL = f"http://127.0.0.1:{PORT}"
SOURCE_CONFIG = json.loads((ROOT / "config.json").read_text(encoding="utf-8"))
BACKENDS = {
    str(backend["id"]): os.environ.get(
        f"TRIBU_BACKEND_SQUAD_{backend['squad']}_URL",
        f"http://127.0.0.1:{8080 + index}",
    ).rstrip("/")
    for index, backend in enumerate(SOURCE_CONFIG["backends"], start=1)
}


def build_config() -> dict[str, object]:
    return {
        "schemaVersion": 1,
        "tribu": SOURCE_CONFIG["tribu"],
        "frontendUrl": BASE_URL,
        "allowedOrigin": BASE_URL,
        "backends": [
            {
                **backend,
                "baseUrl": f"{BASE_URL}/backend/{backend['id']}/",
                "healthPath": backend.get("healthPath", "/api/health").lstrip("/"),
                "docsPath": backend.get("docsPath", "/docs").lstrip("/"),
                "openapiPath": backend.get("openapiPath", "/v3/api-docs").lstrip("/"),
            }
            for backend in SOURCE_CONFIG["backends"]
        ],
    }


class DevIntegrationHandler(SimpleHTTPRequestHandler):
    def do_GET(self) -> None:  # noqa: N802
        if self._serve_generated_config():
            return
        if self.path.startswith("/backend/") and self.path.count("/") == 2:
            self.send_response(301)
            self.send_header("Location", self.path + "/")
            self.end_headers()
            return
        if self._proxy_backend():
            return
        super().do_GET()

    def do_HEAD(self) -> None:  # noqa: N802
        if self._serve_generated_config(head_only=True):
            return
        if self.path.startswith("/backend/") and self.path.count("/") == 2:
            self.send_response(301)
            self.send_header("Location", self.path + "/")
            self.end_headers()
            return
        if self._proxy_backend(head_only=True):
            return
        super().do_HEAD()

    def _serve_generated_config(self, head_only: bool = False) -> bool:
        if self.path not in {"/config.json", "/config.example.json"}:
            return False

        body = json.dumps(build_config(), ensure_ascii=False, indent=2).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        if not head_only:
            self.wfile.write(body)
        return True

    def _proxy_backend(self, head_only: bool = False) -> bool:
        route = self._matched_route()
        if route is None:
            return False

        prefix, upstream = route
        request_path = self.path[len(prefix) :]
        if request_path == "":
            request_path = "/"

        parts = urlsplit(request_path)
        upstream_url = upstream.rstrip("/") + parts.path
        if parts.query:
            upstream_url += f"?{parts.query}"

        request = Request(upstream_url, method="HEAD" if head_only else "GET")
        request.add_header("Accept", "*/*")

        try:
            with urlopen(request) as response:
                body = b"" if head_only else response.read()
                if not head_only and self._should_rewrite_openapi(request_path):
                    body = self._rewrite_openapi_servers(body, prefix)
                self.send_response(response.status)
                for key, value in response.headers.items():
                    if key.lower() in {"transfer-encoding", "connection", "content-length"}:
                        continue
                    if body and self._should_rewrite_openapi(request_path) and key.lower() == "content-type":
                        continue
                    self.send_header(key, value)
                if body and self._should_rewrite_openapi(request_path):
                    self.send_header("Content-Type", "application/json; charset=utf-8")
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                if not head_only:
                    self.wfile.write(body)
        except HTTPError as error:
            body = b"" if head_only else error.read()
            self.send_response(error.code)
            for key, value in error.headers.items():
                if key.lower() in {"transfer-encoding", "connection", "content-length"}:
                    continue
                self.send_header(key, value)
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            if not head_only and body:
                self.wfile.write(body)
        except URLError as error:
            body = str(error).encode("utf-8")
            self.send_response(502)
            self.send_header("Content-Type", "text/plain; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            if not head_only:
                self.wfile.write(body)

        return True

    def _should_rewrite_openapi(self, request_path: str) -> bool:
        path = request_path.split("?", 1)[0].rstrip("/")
        return path.endswith("/v3/api-docs")

    def _rewrite_openapi_servers(self, body: bytes, prefix: str) -> bytes:
        try:
            payload = json.loads(body.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            return body

        if not isinstance(payload, dict):
            return body

        payload["servers"] = [{"url": prefix}]
        return json.dumps(payload, ensure_ascii=False).encode("utf-8")

    def _matched_route(self) -> tuple[str, str] | None:
        parts = self.path.split("/", 3)
        if len(parts) >= 3 and parts[1] == "backend" and parts[2] in BACKENDS:
            return f"/backend/{parts[2]}", BACKENDS[parts[2]]
        return None

    def log_message(self, format: str, *args) -> None:  # noqa: A003
        return


def main() -> None:
    server = ThreadingHTTPServer(("127.0.0.1", PORT), lambda *args, **kwargs: DevIntegrationHandler(*args, directory=str(ROOT), **kwargs))
    print(f"Frontend integrado de la Tribu en http://127.0.0.1:{PORT}")
    for backend_id, upstream in BACKENDS.items():
        print(f"Backend {backend_id}, origen local: {upstream}")
    server.serve_forever()


if __name__ == "__main__":
    main()
