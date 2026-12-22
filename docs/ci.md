# Intégration continue

Depuis le 22/11/2026, la CI des dépôts publics SymSvel s'exécute sur **GitHub-hosted Ubuntu 24.04**, sans runner local. `.github/workflows/ci.yml` utilise Node.js 24, npm et Chromium/Playwright avec ses dépendances système ; déclencheurs : push sur `dev` et `main`, PR vers `dev` ou `main` et déclenchement manuel. `ci.yml.stub` est une archive inactive.

Les runners auto-hébergés du mainteneur restent réservés aux dépôts privés `symsvel-packages` et `symsvel-recipes`. Les validations CI ne remplacent pas les crash-tests locaux.

## Formatage automatique avant commit

Activer une fois par clone avec `sh scripts/install-hooks.sh`. Le hook Git versionné `.githooks/pre-commit` appelle `scripts/pre-commit-format.sh` : il exécute Prettier local sur les fichiers compatibles présents dans l'index Git et les réindexe. Les chemins contenant des espaces sont pris en charge. Cette approche ne reformate pas tout le dépôt et ne nécessite aucune dépendance supplémentaire au-delà de `npm install` / `npm ci`.

**Important :** les hooks Git sont locaux et ne s'exécutent pas lors des commits réalisés par l'API GitHub. Pour ces modifications distantes, appliquer explicitement Prettier avant de pousser. La CI conserve `prettier --check .` comme filet de sécurité. Le hook n'est pas installé automatiquement par `npm install` pour éviter de modifier la configuration Git du développeur sans son accord.

## Autoformatage sur runners (15/11/2026)

Le workflow CI exécute maintenant `npm run format` immédiatement après `npm ci`, avant les tests. Sur une branche de travail du dépôt (push sur `dev` ou PR interne vers `dev`/`main`), si Prettier a modifié des fichiers suivis, le workflow les commite et les pousse avec le compte GitHub Actions. Les tests QA s'exécutent ensuite sur le contenu formaté. Sur `main` et les PR issues d'un fork, le workflow ne pousse pas et échoue en cas de dérive de formatage.

Cette automatisation nécessite que les paramètres GitHub Actions du dépôt autorisent le jeton `GITHUB_TOKEN` à écrire dans le dépôt et que la branche accepte ces pushes. Un push effectué par ce jeton ne relance normalement pas un autre workflow GitHub Actions ; le job en cours exécute donc lui-même la QA après le formatage. Les contrôles et statuts GitHub peuvent rester attachés au commit déclencheur, et le crash-test local reste obligatoire. Le hook pre-commit reste utile pour les commits locaux mais n'est plus nécessaire pour corriger les commits envoyés par l'API.

## Poussées concurrentes et synchronisation (15/11/2026)

Plusieurs exécutions CI peuvent démarrer sur la même branche de PR après des commits rapprochés. Sans synchronisation, le second commit de formatage est refusé par Git en `non-fast-forward` (`fetch first`), même si le premier a déjà corrigé le fichier. Le job `test` est désormais sérialisé par branche avec `concurrency` (`cancel-in-progress: false`) et, avant tout push de formatage, récupère la tête distante puis rebase son commit sur celle-ci. Le push reste **sans force** ; un conflit de rebase fait échouer le job sans écraser de changement. La sérialisation évite les chevauchements entre jobs, pas les modifications externes : la vérification Git au moment du push reste nécessaire. L'autocorrection sur un commit GitHub Actions ne relance pas automatiquement la CI ; les tests s'exécutent dans le même job sur le contenu formaté.

## Releases sur GitHub-hosted (22/11/2026)

La publication de tags `vX.Y.Z` par `.github/workflows/release.yml` s'exécute sur GitHub-hosted Ubuntu 24.04. Elle conserve Node.js 24 et Playwright avec `--with-deps`, la vérification du tag, les contrôles existants et la création de GitHub Release via `actions/github-script@v7`. Aucun tag n'a été créé durant cette migration ; la validation d'une release réelle reste nécessaire.

## Navigation BO des modules (16/11/2026)

Les modules installés fournissent chacun leur entrée `bo/src/lib/modules/<slug>/navigation.ts` avec route, libellés FR/EN, ressource et action ACL et chemin GET protégé par le backend. Le dashboard Svelte découvre ces déclarations à la compilation avec `import.meta.glob` et ne montre un lien que si son appel de contrôle via `boApi` aboutit. Aucun module absent n'est affiché, et les accès refusés n'apparaissent pas dans les menus. Les autorisations restent vérifiées sur le backend, sans nouvel endpoint ni registre central Symfony. Tooling synchronise les fichiers, puis produit le build statique. Tests Vitest `navigation.test.ts` et CT XT des routes `/admins`, `/users`, `/settings` requis.

## Diagnostic de l'absence de menus BO sur XT (16/11/2026)

Le dashboard affiche désormais le nombre de modules déclarés dans le build SvelteKit. Si le compteur vaut zéro, l'assemblage du BO servi au navigateur ne contient pas les déclarations `src/lib/modules/*/navigation.ts` : vérifier la synchronisation Svelte puis reconstruire et republier `bo/build`. Si le compteur est supérieur à zéro mais qu'aucun lien n'apparaît, vérifier les appels GET protégés `/apibo/admins`, `/apibo/users`, `/apibo/settings` dans l'onglet Réseau et leurs codes HTTP. Les ACL continuent de s'appliquer en backend, jamais par simple affichage de liens.

Les chemins du dashboard sont compilés via `import.meta.glob` au build, et non chargés à l'exécution. Une simple installation Composer sans nouveau build BO peut donc laisser un ancien JavaScript dans le navigateur. Le nouveau transport de session est détaillé dans `docs/api-client.md`; même un reload du dashboard doit pouvoir retrouver son access token grâce au refresh cookie HttpOnly une fois la mise à jour Auth et Back déployée.

## CI des branches de chantier (historique, 19/11/2026)

Les pushes sur `feat/**` déclenchent désormais la CI locale du BO avant toute intégration sur `dev`. Cela permet de vérifier le design system sur `feat/bo-theme-design-system` sans ouvrir une seconde PR dans le dépôt. La CI reste sur runners auto-hébergés ; la CD conserve son déclenchement séparé. Éviter les pushes de correction redondants tant qu'un run est en cours.

## Première release fonctionnelle (20/11/2026)

Le libellé historique « Aucun changement fonctionnel » est remplacé par des notes générées à partir des changements réels. La QA doit précéder la GitHub Release, déclenchée exclusivement par un tag Git vérifié. Le CT final sans `--dev` est distinct des quatre CT de développement.

### Variables publiques du client Vite (22/11/2026)

Les clients SvelteKit lisent `import.meta.env.PUBLIC_API_URL`. Vite ne publie
pas `PUBLIC_*` via `import.meta.env` par défaut ; le projet utilise
`envPrefix: ['VITE_', 'PUBLIC_']` dans `vite.config.ts` pour respecter
le préfixe public du contrat SymSvel. Les URL sont des données publiques,
jamais des secrets. Les CD de projets doivent passer `PUBLIC_API_URL`
pendant le build, et non au runtime du serveur statique.

## CI and dependency maintenance (2026-11-29)

Pushes to `dev` and `main`, pull requests targeting either branch (opened, synchronize, reopened), and manual dispatch run the existing QA. Feature-branch pushes no longer duplicate PR checks; superseded executions of the same ref are cancelled. A dev-to-main promotion may intentionally validate both the dev commit and the PR merge ref. Release and deployment workflows are unchanged.

The installed npm lockfile is audited with `npm audit --audit-level=low` before the existing build, type checks, lint and browser tests. No vulnerability is ignored. Weekly Dependabot maintenance groups npm and GitHub Actions updates targeting dev. Major upgrades remain explicit compatibility reviews. No automatic merge. The config becomes active on the default branch; confirm acceptance and the first run after promotion. Security updates use the default branch and are not constrained by the version-update PR limit. Coordinate bot PRs with the one-open-PR-per-repository rule. CI does not replace local CT.

Dependabot pull requests are read-only: formatting drift is checked, never pushed back by CI. The existing same-repository formatting behavior remains unchanged for maintainers.

FR : si une mise à jour de Prettier ou de son plugin Svelte entraîne une dérive, le mainteneur peut appliquer le formatage produit par la CI sur la branche de la PR Dependabot existante, puis relancer la qualification complète. Ne pas assouplir les droits du bot ni désactiver le contrôle.

EN: if a Prettier or Svelte plugin update causes formatting drift, the maintainer may apply the CI-generated formatting on the existing Dependabot PR branch and qualify it again. Do not relax bot permissions or disable the check.

### Qualified npm security update

The blocking npm audit exposed vulnerable SvelteKit, static adapter and lint-tool dependencies. The lockfile was regenerated with `npm audit fix --package-lock-only --ignore-scripts` (no `--force`), then validated on an isolated qualification branch with `npm ci`, a blocking audit, formatting, Chromium, QA and the static build check. Direct dependency constraints remain unchanged. The transitive minimatch upgrade from 10 to 11 follows the updated ESLint and TypeScript ESLint requirements. Only the qualified lockfile is integrated; the temporary qualification workflow is not included on dev.

## English fallback

The BO resolver uses the requested normalized base ISO code, then English. Generated overrides, legacy translations and module-owned dictionaries retain their existing priority within each language. The host initializes its unselected UI language from the browser after hydration; an explicit choice is never replaced. The standalone login retains both French and English copy without moving ownership of Auth translation keys. The API locale defaults to English when no valid browser language is available. Existing French browser tests explicitly select fr-FR; dedicated browser and unit tests verify English fallback. Project overrides and the translation editing language are not rewritten.

## Modèle de CD projet / Project deployment template (2026-12-01)

FR : `.github/workflows/deploy.yml.stub` remplace l'ancien fichier `deploy.yml.exemple`, initialement à contenu identique. Le clone natif du composant le livre sans activation. Avant le premier push du projet, configurer `PUBLIC_API_URL` et `DEPLOY_PATH` (voir le garde-fou ci-dessous) et, si souhaité, le nom du workflow et son groupe de concurrence. Configurer les secrets GitHub `SSH_HOST`, `SSH_USER`, `SSH_PORT`, `SSH_PRIVATE_KEY`, `SSH_KNOWN_HOSTS` sur le dépôt projet. Renommer en `deploy.yml`, puis pousser sur la branche `main` utilisée par Setup. Le workflow accepte exclusivement `workflow_dispatch` : un push ne lance pas de déploiement. La vérification de la clé hôte SSH reste stricte. Attention : rsync avec `--delete` ne doit cibler qu'un répertoire de publication dédié aux fichiers statiques. Ne pas copier les secrets dans le dépôt. La CD réelle est à valider au CT.

EN: `.github/workflows/deploy.yml.stub` replaces `deploy.yml.exemple` originally without changing its content. Native component installation delivers the inactive template. Before the first project push, configure `PUBLIC_API_URL` and `DEPLOY_PATH` (see the guard below), and optionally the workflow name and concurrency group. Configure the five GitHub SSH secrets listed above, rename to `deploy.yml`, and push to the project `main` branch used by Setup. Only manual/API workflow dispatch is enabled, never push-triggered deployment. Strict SSH host verification is retained. The rsync deletion target must contain only dedicated static publication files. Never commit secrets. Actual deployment remains part of CT.

## Correctif de sécurité npm / npm security update (2026-12-01)

FR : les audits CI ont détecté l'avis critique GHSA-ghv9-86vm-4v8m sur cross-spawn 7.0.6. La qualification isolée [46658250082](https://github.com/Symsvel-Framework/symsvel-bo/actions/runs/46658250082) a utilisé `npm update cross-spawn --package-lock-only --ignore-scripts --no-audit --no-fund`, puis `npm ci`, audit bloquant, formatage, Chromium, QA complète et vérification du build et du stub CD inactif. Les trois interfaces sont vertes, zéro vulnérabilité signalée par l'audit. Seule l'entrée transitive cross-spawn passe à 7.1.2 dans le lockfile ; aucune contrainte directe, aucun contournement de l'audit ni changement de workflow actif. La CI dev post-intégration et le CT projet restent requis.

EN: the blocking audit detected critical advisory GHSA-ghv9-86vm-4v8m in cross-spawn 7.0.6. Isolated qualification run 46658250082 resolved only this transitive dependency, then passed npm ci, blocking audit, formatting, Chromium, full QA, static build and inactive CD stub checks on all three interfaces. Only the cross-spawn lock entry changes to 7.1.2. No direct dependency constraint, active workflow or audit policy changes. Post-integration dev CI and project CT remain required.

## Workflow de déploiement du projet / Project deployment workflow

FR : le squelette exclut les workflows internes au framework. Après avoir renommé `.github/workflows/deploy.yml.stub` en `deploy.yml` et configuré la destination, ajouter et commiter le fichier actif normalement, sans `git add -f`. Vérifier sa présence avec `git ls-files .github/workflows/deploy.yml` après ajout ; le Setup ne peut déclencher qu'un workflow publié sur la branche par défaut du dépôt projet. La CI teste les règles d'exclusion Git avec `git check-ignore --no-index`.

EN: the template ignores framework-only workflows. After renaming `.github/workflows/deploy.yml.stub` to `deploy.yml` and configuring the destination, stage and commit the active file normally without `git add -f`. Verify it with `git ls-files .github/workflows/deploy.yml` after staging; Setup can only dispatch a workflow published on the project's default branch. CI checks the ignore rules with `git check-ignore --no-index`.

## Correctif sécurité ws / ws security fix (2026-12-02)

FR : GHSA-37g9-w4hg-h9qr (CVE-2026-140009) : dépendance transitive de développement de Vitest Browser, ws 8.22.0 remplacé par 8.23.0 dans le lockfile, sans modification de package.json. Le contrôle npm audit --audit-level=low et la QA complète restent obligatoires ; npm ci doit vérifier l'intégrité de l'archive. Aucun contournement de l'audit.

EN: GHSA-37g9-w4hg-h9qr (CVE-2026-140009): Vitest Browser transitive development dependency ws 8.22.0 updated to 8.23.0 in the lockfile, without changing package.json. npm audit --audit-level=low and full QA remain mandatory; npm ci must verify archive integrity. No audit bypass.

FR : un booléen de maintenance explicitement vrai sans mode reconnu donne l'état `active`, distinct d'une disponibilité inconnue. Les trois interfaces affichent alors la page autonome ; seule une maintenance explicitement fonctionnelle permet l'exception de gestion BO. Une réponse API ordinaire ne réduit pas un blocage confirmé ; une sonde fraîche est nécessaire. Tests unitaires de régression ajoutés ; CT conjoint encore requis.

EN: an explicit true maintenance flag without a recognized mode yields `active`, distinct from unknown availability. All three interfaces show the standalone page; only explicit functional maintenance allows the BO management exception. An ordinary API response cannot reduce a confirmed restriction; a fresh probe is required. Regression unit tests added; joint CT remains required.

## Correctif minimatch / minimatch security update

FR : `minimatch` est verrouillé en 11.0.10 (GHSA-3924-r96c-gp9w) via `npm update minimatch --package-lock-only --ignore-scripts --no-audit --no-fund`. La CI conserve `npm ci` et `npm audit --audit-level=low`, suivis des contrôles habituels. Aucun changement de contrainte de dépendance directe.

EN: `minimatch` is locked to 11.0.10 (GHSA-3924-r96c-gp9w) using the targeted npm lock update above. CI retains `npm ci`, `npm audit --audit-level=low` and the existing checks. No direct dependency constraint change.

FR : pour la promotion stable éditoriale, les qualifications navigateur Documents et Menus utilisent les commits dev validés `04b7cd4d` et `a34fc67b`. Une branche de promotion déclenche la CI malgré le dernier commit de formatage `[skip ci]` de dev. EN: stable editorial promotion uses qualified Documents and Menus dev commits `04b7cd4d` and `a34fc67b` for browser qualification. A promotion branch triggers CI despite the last dev formatting commit carrying `[skip ci]`.

## Protection de la CD statique / Static deployment guard (2026-12-13)

FR : dans `deploy.yml.stub`, modifier uniquement les deux variables du job `PUBLIC_API_URL` (origine HTTPS réelle) et `DEPLOY_PATH` (répertoire absolu dédié à cette interface). Le build et son contrôle utilisent la même URL, rsync utilise le même chemin validé. Le précontrôle échoue avant le checkout, le build et SSH si les valeurs sont absentes, d'exemple ou manifestement invalides (dont traversée de répertoires). Les diagnostics suivent la locale du runner, avec repli EN. Aucun changement de secrets, de déclenchement ou de transport. Les tests exécutent le vrai bloc de contrôle du stub et vérifient les diagnostics FR/EN. La destination doit rester exclusivement réservée à la publication statique ; les droits et la destination réelle sont à qualifier au CT.

EN: customize only the job-level `PUBLIC_API_URL` (real HTTPS origin) and `DEPLOY_PATH` (dedicated absolute interface directory) in `deploy.yml.stub`. The build and its check use the same URL; rsync uses the same validated path. Missing, example or clearly invalid values, including path traversal, fail before checkout, build or SSH. Diagnostics follow runner locale with EN fallback. Secrets, dispatch and transport are unchanged. Tests execute the actual template guard and check FR/EN diagnostics. The destination must be reserved exclusively for static publication; actual destination and permissions remain CT requirements.

## Maintenance npm — semver (2026-12-18)

FR : l’audit bloquant de la CI App après intégration de la PR de maintenance #17 a détecté GHSA-rfgr-cjwv-66j6 (ReDoS dans l’analyse des plages de versions de node-semver). App, BO et Front verrouillaient la dépendance transitive de développement `semver` en 7.8.5. Le correctif sur `dev` utilise `npm update semver --package-lock-only --ignore-scripts --no-audit --no-fund` et ne modifie que l’entrée `semver` (7.8.6, URL et intégrité). Les contraintes directes et `package.json` restent inchangés. `npm ci --ignore-scripts --no-audit --no-fund` et `npm audit --audit-level=low` ont réussi localement avec zéro vulnérabilité signalée ; la CI complète existante reste obligatoire, puis CT projet avant promotion stable. Aucun assouplissement de l’audit.

EN: the blocking App CI audit after maintenance PR #17 was merged detected GHSA-rfgr-cjwv-66j6 (ReDoS in node-semver range parsing). App, BO and Front locked the transitive development dependency `semver` at 7.8.5. The dev fix uses `npm update semver --package-lock-only --ignore-scripts --no-audit --no-fund` and changes only the `semver` entry (7.8.6, URL and integrity). Direct constraints and `package.json` remain unchanged. `npm ci --ignore-scripts --no-audit --no-fund` and `npm audit --audit-level=low` succeeded locally with zero reported vulnerabilities; full existing CI and project crash tests are still required before stable promotion. No audit bypass.

FR : rétroportage stable limité à l’entrée `semver` du verrou npm ; aucune autre dépendance ni fonctionnalité dev n’est promue. L’audit et la CI du candidat stable, puis le CT projet, restent requis.

EN: stable backport limited to the npm lock’s `semver` entry; no other dependency or dev feature is promoted. The stable candidate’s audit and CI, then project crash testing, are still required.
