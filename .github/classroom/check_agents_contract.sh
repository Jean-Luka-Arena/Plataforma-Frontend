#!/usr/bin/env bash
set -euo pipefail
repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$repo_root"
grep -q 'solo lectura' AGENTS.md
grep -q 'iteraciones/' AGENTS.md
grep -q '.github/' AGENTS.md
grep -q 'config.schema.json' AGENTS.md
grep -q 'frontend compartido' AGENTS.md
grep -q 'No crear un documento de prototipos' AGENTS.md
