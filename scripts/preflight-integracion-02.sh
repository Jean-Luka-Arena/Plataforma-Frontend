#!/usr/bin/env bash

set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$repo_root"
python3 .github/classroom/check_iteration_outputs.py integracion-02
TRIBU_FRONTEND_URL="$(python3 -c 'import json; print(json.load(open("config.json"))["frontendUrl"])')" npm run test:e2e:mvp

