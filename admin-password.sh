#!/usr/bin/env bash
set +x
set -euo pipefail
home="${ERKA_HOME:-$HOME/.local/share/erka}"
cd "$home/current"
[[ -t 0 && -f scripts/admin-password.ts && -r "$home/shared/runtime.env" ]] || {
  echo 'Önce güncel sürümü dağıtın ve komutu VPS terminalinde çalıştırın.' >&2
  exit 1
}
echo 'erka-admin için iki aşamalı doğrulama kapatılacak ve mevcut oturumlar sonlandırılacak.'
if [[ ${1:-} == --setup ]]; then
  exec env -i HOME="$HOME" PATH="$PATH" node --env-file="$home/shared/runtime.env" --import tsx scripts/admin-password.ts --setup
fi
unset first second
IFS= read -rs -p 'Yeni parola (15–128 karakter): ' first
printf '\n'
IFS= read -rs -p 'Yeni parolayı tekrarlayın: ' second
printf '\n'
[[ "$first" == "$second" ]] || { echo 'Parolalar eşleşmedi.' >&2; exit 1; }
printf '%s' "$first" | env -i HOME="$HOME" PATH="$PATH" node --env-file="$home/shared/runtime.env" --import tsx scripts/admin-password.ts
