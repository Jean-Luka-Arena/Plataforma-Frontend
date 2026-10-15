#!/usr/bin/env bash

set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$repo_root"

required_files=(
  "AGENTS.md"
  "README.md"
  "index.html"
  "styles.css"
  "app.js"
  "config.json"
  "config.example.json"
  "config.schema.json"
  "package.json"
  "playwright.config.js"
  "scripts/dev-server.sh"
  "scripts/smoke-mvp.sh"
  "scripts/smoke_mvp.py"
  "scripts/preflight-integracion-01.sh"
  "scripts/preflight-integracion-02.sh"
  "iteraciones/README.md"
  "iteraciones/integracion-01.md"
  "docs/integracion/recorrido-mvp.md"
  "docs/arquitectura/c4-contenedores-template.md"
  "iteraciones/integracion-02.md"
  "entregas/README.md"
  "entregas/integracion-01-template.md"
  "entregas/integracion-02-template.md"
  "docs/vision/vision-tribu-template.md"
  "docs/analisis/modelo-dominio-template.md"
  "docs/analisis/modelo-dominio-template.puml"
  "docs/arquitectura/api-integracion-template.md"
  "docs/operacion/guia-tribu-template.md"
  "tests/e2e/estructura-front.spec.js"
  "tests/e2e/recorrido-mvp.spec.js"
  "tests/e2e/support/diagnostics.js"
  ".github/workflows/classroom.yml"
  ".github/classroom/run_preflight.sh"
  ".github/classroom/check_required_files.sh"
  ".github/classroom/check_forbidden_files.sh"
  ".github/classroom/check_agents_contract.sh"
  ".github/classroom/check_feedback_guidance.sh"
  ".github/classroom/check_iteration_outputs.py"
)

for path in "${required_files[@]}"; do
  if [[ ! -f "$path" ]]; then
    printf 'Falta el archivo requerido: %s\n' "$path" >&2
    exit 1
  fi
done
