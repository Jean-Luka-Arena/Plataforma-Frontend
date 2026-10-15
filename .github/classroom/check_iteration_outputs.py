#!/usr/bin/env python3
"""Validaciones estructurales del contrato de TPG Tribu."""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path.cwd()
ERRORS: list[str] = []
TRIBU_SQUADS = {"A": {3, 5}, "B": {6, 11}, "C": {4, 8}, "D": {7, 9}, "E": {1, 10}, "F": {2}}


def main() -> None:
    if len(sys.argv) != 2 or sys.argv[1] not in {
        "starter", "presentacion-inicial", "integracion-01", "integracion-02"
    }:
        raise SystemExit("Uso: check_iteration_outputs.py <starter|presentacion-inicial|integracion-01|integracion-02>")
    mode = sys.argv[1]
    common_checks()
    if mode in {"presentacion-inicial", "integracion-01", "integracion-02"}:
        frontend_checks()
    if mode in {"integracion-01", "integracion-02"}:
        integracion_01_checks()
    if mode == "integracion-02":
        integracion_02_checks()
    if ERRORS:
        print(f"Preflight {mode}: {len(ERRORS)} hallazgo(s)")
        for error in ERRORS:
            print(f"- {error}")
        raise SystemExit(1)
    print(f"Preflight {mode}: OK")


def common_checks() -> None:
    for path in (
        "README.md", "AGENTS.md", "index.html", "styles.css", "app.js", "config.json",
        "config.example.json", "config.schema.json", "package.json", "playwright.config.js",
        "docs/vision/vision-tribu-template.md", "docs/analisis/modelo-dominio-template.md",
        "docs/analisis/modelo-dominio-template.puml", "docs/arquitectura/api-integracion-template.md",
        "docs/arquitectura/c4-contenedores-template.md", "docs/operacion/guia-tribu-template.md",
        "docs/integracion/recorrido-mvp.md",
        "iteraciones/integracion-01.md", "iteraciones/integracion-02.md",
        "entregas/integracion-01-template.md", "entregas/integracion-02-template.md",
        ".github/classroom/check_required_files.sh", ".github/classroom/check_forbidden_files.sh",
        ".github/classroom/check_agents_contract.sh", ".github/classroom/check_feedback_guidance.sh",
        ".github/workflows/classroom.yml", "scripts/preflight-presentacion.sh",
        "scripts/preflight-integracion-01.sh", "scripts/preflight-integracion-02.sh",
        "tests/e2e/support/diagnostics.js",
    ):
        require_file(path)
    if (ROOT / "docs/ux/prototipos-template.md").exists():
        error("Debe eliminarse el template de prototipos: el frontend es el artefacto de interfaz")
    check_config("config.json")
    check_config("config.example.json")
    package = load_json("package.json")
    if package:
        scripts = package.get("scripts", {})
        for key in ("test:e2e:estructura", "test:e2e:mvp"):
            if key not in scripts:
                error(f"package.json debe exponer {key}")
    readme = read_text("README.md")
    if readme and "docs/ux/" in readme:
        error("README.md todavía referencia la carpeta de UX")


def frontend_checks() -> None:
    index = read_text("index.html")
    if index:
        for test_id in ("nav-inicio", "nav-recorrido", "nav-diagnostico", "iniciar-recorrido"):
            if f'data-testid="{test_id}"' not in index:
                error(f"index.html debe declarar el selector de navegación {test_id}")
        if 'lang="es"' not in index:
            error("index.html debe declarar lang=es")
    all_front = "\n".join(read_text(path) for path in ("index.html", "app.js", "styles.css"))
    for stale in ("Backends healthy", "MVP integrado entre dos squads", "Ambos servicios responden"):
        if stale.casefold() in all_front.casefold():
            error(f"El starter conserva contenido de un panel genérico de health: {stale}")
    for path in ("tests/e2e/estructura-front.spec.js", "tests/e2e/recorrido-mvp.spec.js"):
        require_file(path)
    require_file("tests/e2e/support/diagnostics.js")
    structure = read_text("tests/e2e/estructura-front.spec.js")
    if structure and "@estructura" not in structure:
        error("La prueba de estructura debe llevar la etiqueta @estructura")


def integracion_01_checks() -> None:
    for path in (
        "docs/vision/vision-tribu.md", "docs/analisis/modelo-dominio.md",
        "docs/analisis/modelo-dominio.puml", "docs/arquitectura/api-integracion.md",
        "docs/arquitectura/c4-contenedores.md", "docs/integracion/recorrido-mvp.md",
        "docs/operacion/guia-tribu.md", "entregas/integracion-01.md",
    ):
        require_file(path)
    model = read_text("docs/analisis/modelo-dominio.md")
    if model and not all(token in model for token in ("## Fuentes consolidadas", "## Instancias y trazabilidad")):
        error("El modelo global debe dejar trazabilidad de fuentes y reconciliación con Squads")
    recorrido = read_text("docs/integracion/recorrido-mvp.md")
    if recorrido and not table_has_completed_row(recorrido):
        error("recorrido-mvp.md necesita al menos un paso de negocio completo")
    if recorrido:
        selectors = selectors_from_journey(recorrido)
        if not selectors:
            error("recorrido-mvp.md debe documentar al menos un data-testid en la columna de controles")
        if len(selectors) != len(set(selectors)):
            error("recorrido-mvp.md repite un data-testid; cada control debe tener un identificador único")
        source = "\n".join(read_text(path) for path in ("index.html", "app.js", "styles.css"))
        for selector in selectors:
            if selector not in {"data-testid", "tests/e2e/recorrido-mvp.spec.js"} and selector not in source:
                error(f"El identificador documentado {selector!r} no aparece en el frontend")


def integracion_02_checks() -> None:
    require_file("entregas/integracion-02.md")
    spec = read_text("tests/e2e/recorrido-mvp.spec.js")
    if spec and "@mvp" not in spec:
        error("La prueba del recorrido debe llevar la etiqueta @mvp")
    if spec and "getByTestId" not in spec:
        error("La prueba MVP debe interactuar con la UI mediante selectores")
    if spec and any(marker in spec for marker in ("Reemplazar estos pasos", "prueba de recorrido", "accion-explorar")):
        error("tests/e2e/recorrido-mvp.spec.js todavía conserva el recorrido de ejemplo y debe probar el flujo real")
    app = read_text("app.js")
    if "La tribu completa este resultado con sus módulos" in app or "Recibimos:" in app:
        error("app.js conserva una respuesta simulada del starter; el resultado debe venir del recorrido integrado")
    if spec and "toContainText" not in spec:
        error("La prueba MVP debe comprobar un cambio visible producido por el flujo de negocio")


def table_has_completed_row(text: str) -> bool:
    for line in text.splitlines():
        if not line.startswith("|") or line.count("|") < 7 or re.match(r"\|\s*[-| ]+\s*\|$", line):
            continue
        cells = [cell.strip() for cell in line.strip("|").split("|")]
        if len(cells) >= 7 and all(cell for cell in cells):
            content = " ".join(cells).casefold()
            generic = ("completar", "primera acción", "control con identificador", "resultado observable", "módulo y squad")
            if cells[0].isdigit() and cells[1] != "Acción de negocio" and not any(value in content for value in generic):
                return True
    return False


def selectors_from_journey(text: str) -> list[str]:
    selectors: list[str] = []
    for line in text.splitlines():
        if not line.startswith("|"):
            continue
        cells = [cell.strip() for cell in line.strip("|").split("|")]
        if len(cells) < 7 or cells[0].casefold() in {"paso", "---"} or not cells[0].isdigit():
            continue
        selectors.extend(re.findall(r"`([A-Za-z][A-Za-z0-9_-]+)`", cells[3]))
    return selectors


def check_config(path: str) -> None:
    payload = load_json(path)
    if not payload:
        return
    ERRORS.extend(config_issues(payload, path))


def config_issues(payload: dict, path: str = "config.json") -> list[str]:
    issues: list[str] = []
    if payload.get("schemaVersion") != 1:
        issues.append(f"{path} debe declarar schemaVersion: 1")
    if not re.fullmatch(r"[A-F]", str(payload.get("tribu", ""))):
        issues.append(f"{path} debe identificar una tribu entre A y F")
    if not valid_https(payload.get("frontendUrl")):
        issues.append(f"{path}.frontendUrl debe ser una URL HTTPS")
    backends = payload.get("backends")
    if not isinstance(backends, list) or not backends:
        issues.append(f"{path}.backends debe contener al menos un backend")
        return issues
    ids, squads = set(), set()
    for index, backend in enumerate(backends, 1):
        if not isinstance(backend, dict):
            issues.append(f"{path}.backends[{index}] debe ser un objeto")
            continue
        for field in ("id", "squad", "module", "baseUrl", "healthPath"):
            if field not in backend:
                issues.append(f"{path}.backends[{index}] no define {field}")
        ident, squad = backend.get("id"), backend.get("squad")
        if not isinstance(ident, str) or not ident.strip():
            issues.append(f"{path}.backends[{index}].id debe ser un texto no vacío")
        elif ident in ids:
            issues.append(f"{path} tiene id de backend duplicado: {ident}")
        else:
            ids.add(ident)
        if not isinstance(squad, int) or isinstance(squad, bool) or squad < 1:
            issues.append(f"{path}.backends[{index}].squad debe ser un entero positivo")
        elif squad in squads:
            issues.append(f"{path} tiene Squad duplicado: {squad}")
        else:
            squads.add(squad)
        if not valid_https(backend.get("baseUrl")):
            issues.append(f"{path}.backends[{index}].baseUrl debe ser HTTPS")
        if not str(backend.get("healthPath", "")).startswith("/"):
            issues.append(f"{path}.backends[{index}].healthPath debe comenzar con /")
    configured_squads = {
        item.get("squad") for item in backends
        if isinstance(item, dict) and isinstance(item.get("squad"), int) and not isinstance(item.get("squad"), bool)
    }
    expected_squads = TRIBU_SQUADS.get(str(payload.get("tribu")))
    if expected_squads is not None and configured_squads != expected_squads:
        issues.append(
            f"{path}.backends debe incluir exactamente los Squads de la Tribu {payload['tribu']}: "
            f"{sorted(expected_squads)}"
        )
    return issues


def valid_https(value: object) -> bool:
    if not isinstance(value, str):
        return False
    try:
        parsed = urlsplit(value)
    except ValueError:
        return False
    return parsed.scheme == "https" and bool(parsed.hostname)


def require_file(path: str) -> None:
    if not (ROOT / path).is_file():
        error(f"Falta el archivo requerido: {path}")


def load_json(path: str) -> dict | None:
    try:
        payload = json.loads((ROOT / path).read_text(encoding="utf-8"))
        if not isinstance(payload, dict):
            error(f"La configuración {path} debe ser un objeto JSON")
            return None
        return payload
    except FileNotFoundError:
        error(f"Falta el archivo requerido: {path}")
    except json.JSONDecodeError as exc:
        error(f"JSON inválido en {path}, línea {exc.lineno}: {exc.msg}")
    return None


def read_text(path: str) -> str:
    try:
        return (ROOT / path).read_text(encoding="utf-8")
    except FileNotFoundError:
        return ""


def error(message: str) -> None:
    ERRORS.append(message)


if __name__ == "__main__":
    main()
