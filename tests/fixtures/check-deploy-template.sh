#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
stub=.github/workflows/deploy.yml.stub
guard=$(mktemp)
trap 'rm -f -- "$guard"' EXIT
awk '
  /^      - name: Validate deployment configuration$/ { active=1; next }
  active && /^      - name: / { exit }
  active && /^          / { sub(/^          /, ""); print }
' "$stub" > "$guard"
test -s "$guard"
bash -n "$guard"
url=https://api.qualification.test
target=/srv/qualification/interface/
expect() {
  local expected=$1 actual=0
  local output
  output=$(env LC_ALL= LC_MESSAGES= LANG="$2" PUBLIC_API_URL="$3" DEPLOY_PATH="$4" bash "$guard" 2>&1) || actual=$?
  [[ "$actual" == "$expected" ]] || { printf '%s\n' "$output" >&2; exit 1; }
  if [[ -n "${5:-}" ]]; then
    grep -Fq -- "$5" <<< "$output"
  fi
}
expect 0 C "$url" "$target"
expect 0 C "$url:8443" /srv/qualification/interface
expect 1 C https://api.example.com "$target" 'Configure PUBLIC_API_URL'
expect 1 fr https://API.EXAMPLE.COM "$target" 'Configurer PUBLIC_API_URL'
expect 1 C https://api.example.com. "$target" 'Configure PUBLIC_API_URL'
expect 1 C https://api..qualification.test "$target" 'Configure PUBLIC_API_URL'
expect 1 de https://api.example.com "$target" 'Configure PUBLIC_API_URL'
expect 1 C https://example.net "$target" 'Configure PUBLIC_API_URL'
expect 1 C '' "$target" 'Configure PUBLIC_API_URL'
expect 1 C http://api.qualification.test "$target" 'Configure PUBLIC_API_URL'
expect 1 C "$url:99999" "$target" 'Configure PUBLIC_API_URL'
expect 1 C "$url" /var/www/example/interface/ 'Configure DEPLOY_PATH'
expect 1 fr "$url" /var/www/example/interface/ 'Configurer DEPLOY_PATH'
expect 1 C "$url" '' 'Configure DEPLOY_PATH'
expect 1 C "$url" / 'Configure DEPLOY_PATH'
expect 1 C "$url" /var/www/ 'Configure DEPLOY_PATH'
expect 1 C "$url" /srv/qualification/../interface 'Configure DEPLOY_PATH'
expect 1 C "$url" /srv/qualification/./interface 'Configure DEPLOY_PATH'
expect 1 C "$url" /srv/qualification//interface 'Configure DEPLOY_PATH'
expect 1 C "$url" '/srv/qualification/interface;bad' 'Configure DEPLOY_PATH'
grep -Fxq '      PUBLIC_API_URL: ${{ vars.PUBLIC_API_URL }}' "$stub"
grep -Fxq '      DEPLOY_PATH: ${{ vars.DEPLOY_PATH }}' "$stub"
# Missing GitHub variables resolve to empty strings and must stop before checkout.
expect 1 C '' '' 'Configure PUBLIC_API_URL'
expect 1 C "$url" '' 'Configure DEPLOY_PATH'
grep -Fq -- 'grep -RqF -- "$PUBLIC_API_URL" build/_app/' "$stub"
grep -Fq -- 'build/ "$SSH_USER@$SSH_HOST:${DEPLOY_PATH%/}/"' "$stub"
printf '%s\n' 'Static deployment template checks passed / Contrôles du modèle CD statique réussis.'
