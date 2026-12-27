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

# Exercise the exact CI qualification shell block without GitHub or SSH.
stub=.github/workflows/deploy.yml.stub
grep -Fxq '  workflow_run:' "$stub"
grep -Fxq '    workflows: [Project CI]' "$stub"
grep -Fxq '    types: [completed]' "$stub"
if grep -Fxq '  push:' "$stub"; then exit 1; fi
grep -Fq "github.event.workflow_run.conclusion == 'success'" "$stub"
grep -Fq "github.event.workflow_run.event == 'push'" "$stub"
grep -Fq 'github.event.workflow_run.head_repository.full_name == github.repository' "$stub"
grep -Fq 'ref: ${{ needs.qualify.outputs.sha }}' "$stub"
gate_dir=$(mktemp -d)
(
    trap 'rm -rf -- "$gate_dir"' EXIT
    awk '
      /^      - name: Verify qualified main revision$/ { active=1; next }
      active && /^        run: \|$/ { script=1; next }
      script && /^          / { sub(/^          /, ""); print; next }
      script { exit }
    ' "$stub" > "$gate_dir/gate"
    test -s "$gate_dir/gate"
    bash -n "$gate_dir/gate"
    cat > "$gate_dir/gh" <<'GH'
#!/usr/bin/env bash
set -euo pipefail
case "$2" in
    */git/ref/heads/main) printf '%s\n' "$FIXTURE_MAIN" ;;
    */actions/workflows/project-ci.yml/runs*) printf '%s\n' "$FIXTURE_CI" ;;
    *) exit 99 ;;
esac
GH
    chmod +x "$gate_dir/gh"
    sha=0123456789012345678901234567890123456789
    other=abcdef0123456789abcdef0123456789abcdef01
    qualify() {
        local expected=$1 event=$2 main=$3 ci=$4 actual=0
        : > "$gate_dir/result"
        env PATH="$gate_dir:$PATH" GITHUB_REPOSITORY=example/project GITHUB_EVENT_NAME="$event" \
            GITHUB_OUTPUT="$gate_dir/result" DEPLOY_SHA="$sha" FIXTURE_MAIN="$main" FIXTURE_CI="$ci" \
            bash "$gate_dir/gate" || actual=$?
        [[ "$actual" == "$expected" ]]
    }
    qualify 0 workflow_run "$sha" success
    grep -Fxq "sha=$sha" "$gate_dir/result"
    qualify 0 workflow_run "$sha" failure
    test ! -s "$gate_dir/result"
    qualify 0 workflow_run "$sha" cancelled
    test ! -s "$gate_dir/result"
    qualify 0 workflow_run "$other" success
    test ! -s "$gate_dir/result"
    qualify 1 workflow_dispatch "$sha" ''
    test ! -s "$gate_dir/result"
    qualify 0 workflow_dispatch "$sha" success
    grep -Fxq "sha=$sha" "$gate_dir/result"
)

if git check-ignore --no-index -q .github/workflows/project-ci.yml; then
    echo 'Consumer project CI must be versionable.' >&2
    exit 1
fi
grep -Fxq 'name: Project CI' .github/workflows/project-ci.yml
