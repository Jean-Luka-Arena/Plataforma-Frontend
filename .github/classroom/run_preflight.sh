#!/usr/bin/env bash

set -euo pipefail

current_branch="${TRIBU_PREFLIGHT_TARGET:-${GITHUB_HEAD_REF:-${GITHUB_REF_NAME:-$(git branch --show-current)}}}"

bash .github/classroom/check_required_files.sh
bash .github/classroom/check_forbidden_files.sh
bash .github/classroom/check_agents_contract.sh
bash .github/classroom/check_feedback_guidance.sh

case "$current_branch" in
  integracion-01)
    python3 .github/classroom/check_iteration_outputs.py integracion-01
    npm run test:e2e:estructura
    ;;
  integracion-02)
    python3 .github/classroom/check_iteration_outputs.py integracion-02
    TRIBU_FRONTEND_URL="$(python3 -c 'import json; print(json.load(open("config.json"))["frontendUrl"])')" npm run test:e2e:mvp
    ;;
  presentacion-inicial)
    python3 .github/classroom/check_iteration_outputs.py presentacion-inicial
    npm run test:e2e:estructura
    ;;
  *)
    python3 .github/classroom/check_iteration_outputs.py starter
    ;;
esac

printf 'Preflight de %s: OK\n' "$current_branch"

