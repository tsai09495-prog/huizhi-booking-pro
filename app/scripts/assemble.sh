#!/usr/bin/env bash
# Assemble the v2.0 skill: copy the unchanged base references next to the upgraded ones.
# Usage: bash scripts/assemble.sh <path-to-base-skill-folder>
set -euo pipefail
here="$(cd "$(dirname "$0")/.." && pwd)"
base="${1:-}"

if [ -z "$base" ]; then
  echo "Usage: bash scripts/assemble.sh <path-to-base-skill-folder>" >&2
  exit 1
fi

if [ ! -d "$base/references" ]; then
  echo "Base skill folder not found: $base" >&2
  exit 1
fi

for f in parameter_guide.md response_templates.md search_and_pricing.md booking_and_payment.md access_and_updates.md; do
  if [ -f "$base/references/$f" ]; then
    cp "$base/references/$f" "$here/references/$f"
    echo "copied $f"
  else
    echo "missing in base: $f" >&2
  fi
done

echo "done. v2.0 references kept: ota_price_comparison.md pricing.md reliability.md tools.md examples.md"
