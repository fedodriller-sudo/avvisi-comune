#!/usr/bin/env bash
# Crea il repo GitHub (se manca) e fa push. Richiede: gh autenticato.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"

GH="${GH_BIN:-}"
if [[ -z "$GH" ]]; then
  for candidate in \
    "$(dirname "$ROOT")/.tools/gh/gh" \
    "$HOME/.local/bin/gh" \
    /opt/homebrew/bin/gh \
    /usr/local/bin/gh; do
    if [[ -x "$candidate" ]]; then
      GH="$candidate"
      break
    fi
  done
fi
if [[ -z "$GH" ]] || ! command -v "$GH" >/dev/null 2>&1; then
  echo "Installa GitHub CLI: https://cli.github.com/"
  exit 1
fi

if ! "$GH" auth status >/dev/null 2>&1; then
  echo "Accedi a GitHub (serve scope workflow per .github/workflows):"
  "$GH" auth login --hostname github.com --git-protocol https --web --scopes "repo,workflow"
else
  if ! "$GH" auth status 2>&1 | grep -q "workflow"; then
    echo "Aggiungo permesso workflow al token (necessario per GitHub Actions)..."
    "$GH" auth refresh -h github.com -s workflow
  fi
fi

NAME="${1:-avvisi-comune}"
if git remote get-url origin >/dev/null 2>&1; then
  echo "Remote origin già configurato — push su main."
  git push -u origin main
else
  "$GH" repo create "$NAME" --public --source=. --remote=origin --push \
    --description "Avvisi locali: manifesti, chiusure strade, ordinanze (PWA + JSON su GitHub Pages)"
fi

echo ""
echo "Ultimo passo su GitHub.com:"
echo "  Repo → Settings → Pages → Build and deployment → Source: GitHub Actions"
echo ""
echo "Dopo il primo push, in Actions si avvia il deploy Pages."