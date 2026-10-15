#!/usr/bin/env bash
set -euo pipefail
repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$repo_root"
python3 .github/classroom/check_iteration_outputs.py presentacion-inicial
npm run test:e2e:estructura
