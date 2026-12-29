# Développement BO : composants natifs et Design System

> Référence des composants publics pour les auteurs de modules (scope `bo`).

## 1. Principe : les modules consomment, le BO hôte dessine

Les pages d'un module apportent leurs données, appels `apibo`, contrôles et
traductions. Le BO hôte apporte l'apparence, le thème, les composants partagés,
la navigation et les interactions visuelles génériques. **Ne pas copier les
composants du BO dans un module**, ni y déclarer une palette de couleurs
concurrente.

Une route source du module `bo/src/routes/exemple/+page.svelte` est synchronisée
par Tooling sous `src/lib/modules/<slug>/routes/**` dans l'interface BO.
Les imports utilisés dans les modules natifs suivent le chemin relatif
`../../../../components/...` depuis une page de premier niveau :

```svelte
<script lang="ts">
	import Button from '../../../../components/Button.svelte';
	import Alert from '../../../../components/Alert.svelte';
	import Dropdown from '../../../../components/Dropdown.svelte';
	import DataTable from '../../../../components/DataTable.svelte';
	import type { DataAction, DataColumn } from '../../../../components/data-table';
	import { boApi } from '../../../../api/session';
</script>
```

Si la route possède davantage de niveaux, **adapter le chemin relatif**.
Ne pas créer d'alias absolu différent de celui du BO. Les pages de modules
n'instancient jamais `AppShell` : il appartient au layout hôte.
Les autorisations sont vérifiées par le Back, pas déduites d'une couleur ou
d'une option visuelle.

### Inventaire des composants publics

| Composant      | Fichier hôte                   | Fonction                                                 |
| -------------- | ------------------------------ | -------------------------------------------------------- |
| **Button**     | `components/Button.svelte`     | Bouton d'action, variantes, attente, état indisponible   |
| **Alert**      | `components/Alert.svelte`      | Message d'erreur, de succès ou informatif                |
| **InputField** | `components/InputField.svelte` | Champ HTML lié avec libellé associé                      |
| **Dropdown**   | `components/Dropdown.svelte`   | Choix contrôlé, clavier et options enrichies             |
| **Modal**      | `components/Modal.svelte`      | Dialogue natif, contenu libre, fermeture contrôlée       |
| **DataTable**  | `components/DataTable.svelte`  | Tableau avec tri déclaré, filtres, actions et pagination |
| **Pagination** | `components/Pagination.svelte` | Sélecteur 10/20/50/100 et navigation de pages            |

`AppShell.svelte` est un composant **interne au BO hôte**, pas une primitive
à importer dans les modules. Il n'existe pas encore de composant public
`Badge`, `Tabs` ou `Accordion` : ne pas documenter de props fictives.

<!-- bo-design-system:start -->

## Design system BO : règles CSS et variables / BO Design System: CSS rules and variables

FR : le BO fournit une fondation CSS native, inspirée du principe des classes composables, sans Bootstrap ni dépendance UI. Les composants Svelte existants restent la référence pour les interactions (Button, Dropdown, DataTable, Modal, etc.). Les classes publiques ci-dessous sont explicites, optionnelles, et indépendantes du métier. Elles ne remplacent ni les composants interactifs ni les ACL. Pour un module, utiliser d'abord les classes publiques, puis des règles CSS locales fondées sur les mêmes variables si nécessaire. Ne pas redéfinir la palette à la racine d'un module.

EN: the BO provides a native, composable CSS foundation, with no Bootstrap or UI dependency. Existing Svelte components remain the reference for interactions (Button, Dropdown, DataTable, Modal, etc.). The public classes below are explicit, opt-in and business-independent. They do not replace interactive components or ACLs. Modules should first use public classes, then local CSS rules using the same variables when needed. Do not redefine the host palette globally from a module.

### Règles CSS publiques / Public CSS rules

- `bo-page` : page standard centrée, largeur maximale `--bo-page-max-width` (1200 px) / Centered standard page, maximum width `--bo-page-max-width` (1200 px).
- `bo-page-wide` : variante de `bo-page` pour les écrans larges, `--bo-page-wide-max-width` (1440 px) / Wide `bo-page` variant, `--bo-page-wide-max-width` (1440 px).
- `bo-page-full` : variante de `bo-page` utilisant toute la largeur disponible dans le shell / `bo-page` variant using all available shell width.
- `bo-page-heading` : grille d’en-tête à espacement commun / Header grid with shared spacing.
- `bo-page-title` : titre principal fluide, `--bo-page-title-size` et `--bo-page-title-tracking` / Fluid main title, `--bo-page-title-size` and `--bo-page-title-tracking`.
- `bo-page-description` : description secondaire sans marge imposée / Secondary description with no imposed margin.
- `bo-section-title` : titre de section compact / Compact section title.

FR : choisir une seule variante de largeur. La largeur du shell `--bo-content-max-width` reste la limite supérieure ; les panneaux embarqués dans Settings ne doivent pas imposer une largeur de page. Les titres conservent leurs balises sémantiques et leurs traductions.

EN: choose a single width variant. The shell's `--bo-content-max-width` remains the upper limit; embedded Settings panels must not impose a page width. Headings retain their semantic tags and translations.


- `bo-stack` : disposition verticale, espace par défaut 12 px / Vertical layout, default 12 px gap.
- `bo-cluster` : disposition horizontale avec retour à la ligne, centrée sur l'axe secondaire / Wrapping horizontal layout, cross-axis centered.
- `bo-grid` : grille responsive sans nombre fixe de colonnes ; largeur cible via `--bo-grid-min` (16 rem) / Responsive grid without a fixed column count; target width via `--bo-grid-min` (16 rem).
- `bo-panel` : surface, bordure, rayon et padding communs / Shared surface, border, radius and padding.
- `bo-panel-muted` : modificateur de `bo-panel` pour une surface secondaire / Modifier of `bo-panel` for a secondary surface.
- `bo-form` : grille de formulaire sans marge imposée / Form grid without imposed margin.
- `bo-label` : libellé de champ sans transformation de casse / Field label without case transformation.
- `bo-control` : champs natifs de saisie, listes select et textarea ; exclut les cases à cocher, radios, fichiers et autres contrôles spécialisés / Native text-entry fields, selects and textareas; excludes checkboxes, radios, files and other specialized controls.
- `bo-fieldset` : bordure et espacement de groupe de champs natif / Native fieldset border and spacing.
- `bo-field-hint` : texte d'aide secondaire / Secondary help text.

FR : conserver les composants interactifs existants et les associations label/contrôle (ou aria-describedby pour les aides). Les classes ne fournissent ni validation ni traduction. La passerelle historique `.panel` reste active dans le BO authentifié, mais exclut les surfaces `bo-panel` et les contrôles `bo-control` explicitement adoptés.

EN: retain interactive components and label/control associations (or aria-describedby for help text). Classes do not provide validation or translation. The legacy `.panel` bridge remains active inside authenticated BO but excludes explicitly adopted `bo-panel` surfaces and `bo-control` controls.

Les utilitaires d'espacement acceptent les niveaux 0 à 8 (0 à 32 px avec le pas par défaut de 4 px). / Spacing utilities accept levels 0 through 8 (0 to 32 px with the default 4 px step).

- `bo-u-gap-0`, `bo-u-gap-1`, `bo-u-gap-2`, `bo-u-gap-3`, `bo-u-gap-4`, `bo-u-gap-5`, `bo-u-gap-6`, `bo-u-gap-7`, `bo-u-gap-8` : Espacement interne flex/grid / Flex/grid gap.
- `bo-u-p-0`, `bo-u-p-1`, `bo-u-p-2`, `bo-u-p-3`, `bo-u-p-4`, `bo-u-p-5`, `bo-u-p-6`, `bo-u-p-7`, `bo-u-p-8` : Padding sur tous les côtés / Padding on all sides.
- `bo-u-px-0`, `bo-u-px-1`, `bo-u-px-2`, `bo-u-px-3`, `bo-u-px-4`, `bo-u-px-5`, `bo-u-px-6`, `bo-u-px-7`, `bo-u-px-8` : Padding dans l'axe inline / Inline padding.
- `bo-u-py-0`, `bo-u-py-1`, `bo-u-py-2`, `bo-u-py-3`, `bo-u-py-4`, `bo-u-py-5`, `bo-u-py-6`, `bo-u-py-7`, `bo-u-py-8` : Padding dans l'axe block / Block padding.
- `bo-u-mt-0`, `bo-u-mt-1`, `bo-u-mt-2`, `bo-u-mt-3`, `bo-u-mt-4`, `bo-u-mt-5`, `bo-u-mt-6`, `bo-u-mt-7`, `bo-u-mt-8` : Marge avant dans l'axe block / Block-start margin.
- `bo-u-mb-0`, `bo-u-mb-1`, `bo-u-mb-2`, `bo-u-mb-3`, `bo-u-mb-4`, `bo-u-mb-5`, `bo-u-mb-6`, `bo-u-mb-7`, `bo-u-mb-8` : Marge après dans l'axe block / Block-end margin.

Les utilitaires par axe (`bo-u-px-*` et `bo-u-py-*`) prennent le dessus sur le padding général ; utiliser une seule classe par propriété. / Axis utilities override general padding; use one class per property.

- `bo-u-between` : distribution sur l'axe principal / Main-axis space between.
- `bo-u-start`, `bo-u-center` : alignement sur l'axe secondaire / Cross-axis start or center.
- `bo-u-full`, `bo-u-min-w-0` : largeur totale, rétrécissement autorisé / Full width, allow shrinking.
- `bo-u-muted`, `bo-u-small` : texte secondaire, petite taille / Secondary text, small type size.
- `bo-u-round-control`, `bo-u-round-surface`, `bo-u-round-full` : rayons communs / Shared corner radii.

Exemple de composition (les titres et actions viennent des dictionnaires natifs) / Layout example (titles and actions come from native dictionaries):

```svelte
<section class="bo-panel bo-stack bo-u-gap-4">
	<header class="bo-cluster bo-u-between">
		<h2>{t.title}</h2>
		<Button onclick={create}>{t.create}</Button>
	</header>
	<div class="bo-grid">
		<!-- Contenu du module / Module content -->
	</div>
</section>
```

### Variables CSS publiques / Public CSS variables

Les valeurs ci-dessous sont définies par le BO dans `src/app.css`. Les couleurs s'adaptent aux thèmes clair, sombre et système ; les variables d'espacement et de dimension restent communes. Les modules consomment les jetons, ils ne changent pas le thème global. / Values are defined by the host in `src/app.css`. Colours follow light, dark and system themes; spacing and geometry are shared. Modules consume tokens rather than change the global theme.

- Espacement / Spacing: `--bo-space-unit`, `--bo-space-0`, `--bo-space-0-5`, `--bo-space-0-75`, `--bo-space-1`, `--bo-space-1-25`, `--bo-space-1-5`, `--bo-space-1-75`, `--bo-space-2`, `--bo-space-2-25`, `--bo-space-2-5`, `--bo-space-3`, `--bo-space-3-5`, `--bo-space-4`, `--bo-space-4-5`, `--bo-space-5`, `--bo-space-6`, `--bo-space-7`, `--bo-space-8`, `--bo-space-9`, `--bo-space-10`, `--bo-space-11`, `--bo-space-12`, `--bo-space-14`, `--bo-space-16`, `--bo-space-18`, `--bo-space-24`.
- Géométrie, tailles et focus / Geometry, sizes and focus: `--bo-radius-control`, `--bo-radius-surface`, `--bo-radius-popover-item`, `--bo-radius-full`, `--bo-control-height`, `--bo-action-height`, `--bo-table-action-height`, `--bo-sort-height`, `--bo-touch-target`, `--bo-focus-width`, `--bo-focus-offset`, `--bo-sidebar-width`, `--bo-topbar-height`, `--bo-content-max-width`, `--bo-grid-min`.
- Typographie / Typography: `--bo-font-size-xs`, `--bo-font-size-sm`, `--bo-font-size-base`, `--bo-font-size-lg`, `--bo-font-size-xl`, `--bo-font-size-2xl`, `--bo-line-height`, `--bo-font-size-title`, `--bo-font-size-label`, `--bo-font-size-filter-label`, `--bo-font-size-nav`, `--bo-font-size-nav-caption`, `--bo-font-size-compact`, `--bo-font-size-account`, `--bo-font-size-group`, `--bo-font-weight-medium`, `--bo-font-weight-action`, `--bo-font-weight-bold`, `--bo-font-weight-strong`, `--bo-line-height-tight`, `--bo-font-family`.
- Couleurs, états et ombre / Colours, states and shadow: `--bo-sidebar-brand`, `--bo-bg`, `--bo-surface`, `--bo-surface-muted`, `--bo-input`, `--bo-input-border`, `--bo-text`, `--bo-muted`, `--bo-border`, `--bo-primary`, `--bo-primary-contrast`, `--bo-focus`, `--bo-sidebar`, `--bo-sidebar-text`, `--bo-sidebar-hover`, `--bo-sidebar-current`, `--bo-sidebar-current-text`, `--bo-danger`, `--bo-danger-contrast`, `--bo-success-bg`, `--bo-success-text`, `--bo-error-bg`, `--bo-error-text`, `--bo-info-bg`, `--bo-info-text`, `--bo-shadow`, `--bo-action-success`, `--bo-action-warning`, `--bo-action-active`, `--bo-action-inactive`, `--bo-action-contrast`, `--bo-action-disabled-bg`, `--bo-action-disabled-fg`, `--bo-action-disabled-border`.

Le pas `--bo-space-unit` vaut 4 px par défaut ; `--bo-space-3` vaut trois pas (12 px), `--bo-space-0-5` un demi-pas (2 px). Les valeurs intermédiaires préservent les espacements historiques ; privilégier les niveaux entiers dans les nouveaux écrans. Les rayons natifs restent 4 px (contrôles) et 6 px (surfaces), les hauteurs de contrôle 44 px. Les points de rupture existants (600 et 900 px) restent des media queries CSS : une variable CSS ne peut pas paramétrer directement une media query classique.

The default `--bo-space-unit` is 4 px; `--bo-space-3` is three steps (12 px), `--bo-space-0-5` half a step (2 px). Intermediate values preserve legacy spacing; prefer whole steps in new screens. Native radii remain 4 px (controls) and 6 px (surfaces), with 44 px control height. Existing breakpoints (600 and 900 px) remain CSS media queries: a CSS custom property cannot directly parameterize a conventional media query.

Exemple de règle spécifique au module / Example module-specific rule:

```css
.editorial-preview {
	padding: var(--bo-space-4);
	border: 1px solid var(--bo-border);
	border-radius: var(--bo-radius-surface);
	background: var(--bo-surface-muted);
	color: var(--bo-text);
}
```

La bordure des champs de saisie utilise `--bo-input-border` (contraste renforcé), et non `--bo-border` réservé aux séparations de surfaces. Les variables internes `--bo-button-bg`, `--bo-button-fg`, `--bo-button-border` ne sont pas un contrat public : utiliser les variantes de Button. Les anciens écrans restent compatibles pendant la migration progressive. CI, contrôles navigateur clair/sombre et crash-tests visuels restent indispensables.

Input borders use `--bo-input-border` (enhanced contrast), not `--bo-border` intended for surface separation. Internal variables `--bo-button-bg`, `--bo-button-fg`, `--bo-button-border` are not a public contract: use Button variants. Legacy screens remain compatible during progressive migration. CI, light/dark browser checks and visual crash tests remain necessary.

Les composants natifs consomment également les variables spécialisées suivantes, pour conserver leurs dimensions et leur comportement tout en permettant une adaptation cohérente au niveau du BO. / Native components also consume the following specialized variables to preserve their dimensions and behavior while allowing consistent host-level adaptation.

- Dimensions des composants / Component dimensions: `--bo-dropdown-option-height`, `--bo-dropdown-menu-max-height`, `--bo-modal-width`, `--bo-drawer-width`, `--bo-modal-max-height`, `--bo-editor-height`, `--bo-language-row-width`, `--bo-language-row-min-width`, `--bo-language-label-width`, `--bo-language-label-mobile-width`, `--bo-language-switcher-width`, `--bo-editor-action-size`.
- Typographie des composants / Component typography: `--bo-font-size-language-label`, `--bo-font-size-language-value`, `--bo-font-size-dropdown-icon`, `--bo-font-size-dropdown-label`, `--bo-font-size-dropdown-code`, `--bo-font-size-modal-title`, `--bo-font-size-modal-close`, `--bo-font-weight-label`, `--bo-font-weight-heavy`, `--bo-line-height-editor`, `--bo-line-height-icon`.
- États et mouvements / States and motion: `--bo-modal-backdrop`, `--bo-dropdown-transition`, `--bo-drawer-transition`, `--bo-disabled-opacity`.

FR : Dropdown, Modal (centrée et drawer), AdminLanguageBar, RichTextEditor et RichTextSurface consomment les jetons natifs pour leurs espacements, dimensions, focus et couleurs. Les valeurs par défaut préservent les tailles existantes ; les composants ne réintroduisent pas de couleur de repli locale. Le style global du BO doit être chargé, y compris dans les fixtures d'intégration. Aucune modification du comportement interactif, des traductions, des raccourcis clavier ou des droits.

EN: Dropdown, Modal (centered and drawer), AdminLanguageBar, RichTextEditor and RichTextSurface consume native tokens for spacing, dimensions, focus and colors. Defaults preserve existing sizes; components do not reintroduce local fallback colors. The global BO stylesheet must be loaded, including in integration fixtures. No change to interaction behavior, translations, keyboard shortcuts or permissions.
FR : le tableau de bord utilise les règles de page, de titre, de panneau et de grille. La maintenance autonome utilise les mêmes surfaces et le même titre, avec `--bo-maintenance-card-width` (520 px) et `--bo-maintenance-logo-size` (56 px). Les notifications de maintenance et l’indicateur de mot de passe consomment les tokens natifs. Aucun changement de logique d’authentification, de traduction ou de maintenance.

EN: the dashboard uses page, heading, panel and grid rules. Standalone maintenance uses the same surfaces and heading, with `--bo-maintenance-card-width` (520 px) and `--bo-maintenance-logo-size` (56 px). Maintenance notices and password feedback use native tokens. No changes to authentication, translation or maintenance logic.
<!-- bo-design-system:end -->

## 2. Couleurs sémantiques : pourquoi, et comment les appeler

**Utiliser `variant` sur `Button` et dans `DataAction`.**
La classe CSS correspondante (`.bo-button-success`, etc.) est produite par
le composant. On ne la colle pas manuellement sur un bouton natif de module
pour contourner ce contrat. Les CSS centralisés sont dans
`symsvel-bo/src/app.css`.

| `variant`   | Usage conseillé                                             | Raison de la couleur                                               | Jeton principal              |
| ----------- | ----------------------------------------------------------- | ------------------------------------------------------------------ | ---------------------------- |
| `primary`   | Action principale, créer, avancer                           | Noir / blanc : appel à l'action neutre, sans annoncer de succès    | `--bo-primary`               |
| `secondary` | Éditer, annuler, revenir, rafraîchir                        | Neutre : action secondaire, non destructive                        | `--bo-surface` / `--bo-text` |
| `success`   | Enregistrer, valider, autoriser, activer                    | Vert : confirmation ou effet positif de l'action                   | `--bo-action-success`        |
| `danger`    | Supprimer, détruire définitivement                          | Rouge : perte ou conséquence destructive à examiner                | `--bo-danger`                |
| `warning`   | Désactiver, suspendre, révoquer un droit réversible         | Orange : retrait réversible demandant l'attention                  | `--bo-action-warning`        |
| `active`    | Afficher une **action** explicitement liée à l'état actif   | Bleu : signale une situation active, sans suggérer une suppression | `--bo-action-active`         |
| `inactive`  | Afficher une **action** explicitement liée à l'état inactif | Orange : signale une situation désactivée                          | `--bo-action-inactive`       |

La couleur s'applique à la **finalité du bouton**. Par exemple, si un pays
est actif, l'action « Désactiver » utilise `warning`, **pas** `active` ;
si le pays est inactif, l'action « Activer » utilise `success`.
L'état actuel peut être écrit en texte « Actif » / « Inactif » dans
une cellule indépendante. Ne pas confondre « révoquer temporairement »
(`warning`) et « supprimer définitivement » (`danger`).

**Priorité des états :** `disabled` ou `loading` prime toujours sur
`variant`. En clair, le bouton désactivé devient gris clair avec du texte
gris suffisamment contrasté. En sombre, fond gris moyen et texte
`rgba(255, 255, 255, 0.8)`. Un blanc semi-transparent sur du gris trop pâle
serait illisible. Le contraste et l'état de focus restent obligatoires ;
une couleur seule ne doit jamais être l'unique information.

```svelte
<Button variant="primary" onclick={create}>Créer</Button>
<Button variant="secondary" onclick={cancel}>Annuler</Button>
<Button variant="success" type="submit" loading={saving}>Enregistrer</Button>
<Button variant="danger" onclick={remove} disabled={!canDelete}>Supprimer</Button>
<Button variant="warning" onclick={disable}>Désactiver</Button>
```

Ne pas coder `background: #...` pour un bouton, ni utiliser la variante
`danger` pour un simple champ invalide : employer `Alert kind="error"`.

### Référence des couleurs et surfaces

Les jetons sont résolus automatiquement par le thème clair, sombre ou
`prefers-color-scheme`. **Ne pas recopier leurs valeurs hexadécimales dans
le module**. Les couleurs ont une signification visuelle distincte :

| Famille             | Jetons CSS                                                                                                         | Pourquoi                                                       |
| ------------------- | ------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------- |
| Surfaces            | `--bo-bg`, `--bo-surface`, `--bo-surface-muted`                                                                    | Séparer fond, panneau et sous-zone sans inventer de blanc fixe |
| Champs              | `--bo-input`, `--bo-border`                                                                                        | Assurer une saisie lisible sur les deux thèmes                 |
| Textes              | `--bo-text`, `--bo-muted`                                                                                          | Hiérarchie de lecture, aide et métadonnées                     |
| Navigation / accent | `--bo-primary`, `--bo-primary-contrast`                                                                            | Identité visuelle et actions primaires                         |
| Focus               | `--bo-focus`                                                                                                       | Repère clavier distinct du survol                              |
| Suppression         | `--bo-danger`, `--bo-danger-contrast`                                                                              | Action destructive                                             |
| Actions             | `--bo-action-success`, `--bo-action-warning`, `--bo-action-active`, `--bo-action-inactive`, `--bo-action-contrast` | Finalité et état des boutons                                   |
| Désactivé           | `--bo-action-disabled-bg`, `--bo-action-disabled-fg`, `--bo-action-disabled-border`                                | État indisponible prioritaire                                  |
| Messages            | `--bo-success-bg/text`, `--bo-error-bg/text`, `--bo-info-bg/text`                                                  | Retours d'opération, **pas** boutons                           |
| Effet de surface    | `--bo-shadow`                                                                                                      | Élévation commune des panneaux/dialogues                       |

Pour les jetons de messages, employer les noms complets :
`--bo-success-bg` et `--bo-success-text`, `--bo-error-bg` et
`--bo-error-text`, `--bo-info-bg` et `--bo-info-text`.
La notation `-bg/text` dans le tableau est seulement un raccourci.

Exemple d'un état textuel **sans inventer de composant Badge** :

```svelte
<span class="account-state" class:is-active={account.enabled}>
	{account.enabled ? t.active : t.inactive}
</span>

<style>
	.account-state {
		color: var(--bo-muted);
	}
	.account-state.is-active {
		color: var(--bo-success-text);
	}
</style>
```

Garder le libellé et, lorsque pertinent, une icône : l'information ne
doit pas être véhiculée par la couleur seule.

## 3. Contrat détaillé des composants

### Button

```svelte
<Button type="submit" variant="success" loading={saving} disabled={!valid} class="my-layout-class">
	{t.save}
</Button>
```

| Prop                                   | Type / défaut                     | Comportement                                                          |
| -------------------------------------- | --------------------------------- | --------------------------------------------------------------------- |
| `children`                             | `Snippet` obligatoire             | Contenu affiché hors attente                                          |
| `type`                                 | HTML `button` / défaut `"button"` | **Jamais de submit implicite** ; passer `"submit"` dans un formulaire |
| `variant`                              | `BoButtonVariant` / `"primary"`   | Sept variantes définies dans `components/button.ts`                   |
| `loading`                              | `boolean` / `false`               | Désactive le bouton et affiche « Patientez… » traduit par le BO       |
| `disabled`                             | Attribut HTML / `false`           | Forcé également par `loading`                                         |
| `onclick`, `aria-*`, `title`, `class`… | `HTMLButtonAttributes`            | Attributs HTML standard, sans API métier ajoutée                      |

Les libellés des modules viennent de leurs dictionnaires, pas d'une
chaîne française codée en dur. `class` sert au layout (espacement,
largeur), **pas** à remplacer la sémantique de `variant`.

### Alert

```svelte
{#if error}<Alert kind="error">{error}</Alert>{/if}
{#if notice}<Alert kind="success">{notice}</Alert>{/if}
<Alert kind="info">{t.help}</Alert>
```

| Prop       | Type / défaut                                | Comportement                      |
| ---------- | -------------------------------------------- | --------------------------------- |
| `kind`     | `"error" \| "success" \| "info"` / `"error"` | Fond et texte via jetons du thème |
| `children` | `Snippet` obligatoire                        | Contenu du message                |

`error` rend `role="alert"` ; `success` et `info` rendent
`role="status"`. Ce composant n'a ni `variant` ni prop `onClose`.

### InputField

```svelte
<InputField
	id="module-label"
	label={t.label}
	type="text"
	bind:value={label}
	required
	maxlength={150}
/>
```

| Prop                                                   | Type / défaut                            | Comportement                  |
| ------------------------------------------------------ | ---------------------------------------- | ----------------------------- |
| `id`                                                   | `string` obligatoire                     | Associe le `label` au champ   |
| `label`                                                | `string` obligatoire                     | Texte affiché                 |
| `value`                                                | `string` bindable / `""`                 | État réactif via `bind:value` |
| `type`                                                 | `HTMLInputAttributes["type"]` / `"text"` | Type de saisie HTML           |
| `required`, `disabled`, `placeholder`, `autocomplete`… | `HTMLInputAttributes`                    | Attributs natifs disponibles  |

`InputField` est un champ texte HTML, pas un sélecteur, un validateur
métier, ni un widget de mot de passe complet. La validation et les
erreurs du module restent sous la responsabilité du parent et du Back.

### Dropdown

```svelte
<script lang="ts">
	let country = $state('FR');
	const options = [
		{ value: 'FR', label: 'France', code: 'FR', icon: '🇫🇷' },
		{ value: 'BE', label: 'Belgique', code: 'BE', icon: '🇧🇪' }
	];
</script>

<Dropdown
	value={country}
	{options}
	label={t.country}
	placeholder={t.choose}
	disabled={saving}
	onChange={(value) => {
		country = value;
	}}
/>
```

| Prop          | Type / défaut                         | Comportement                                                     |
| ------------- | ------------------------------------- | ---------------------------------------------------------------- |
| `value`       | `string` obligatoire                  | Option courante, contrôlée par le parent                         |
| `options`     | `DropdownOption[]` obligatoire        | `{ value: string, label: string, code?: string, icon?: string }` |
| `label`       | `string` obligatoire                  | Libellé accessible du déclencheur                                |
| `onChange`    | `(value: string) => void` obligatoire | Appelé seulement si la sélection change                          |
| `disabled`    | `boolean` / `false`                   | Interdit l'ouverture et la sélection                             |
| `placeholder` | `string` / `"—"`                      | Affiché quand aucune valeur ne correspond                        |

Navigation clavier : flèches, Home/End, Entrée/Espace, Échap et Tab.
Le panneau possède `role="listbox"`. Le composant ne crée pas de
`<select>` HTML caché et ne soumet pas de valeur de formulaire à votre
place : le parent soumet sa propre valeur dans l'appel API.

**Attention aux accordéons :** le menu est positionné en `absolute`.
Éviter `overflow: hidden` et les contextes empilés qui le coupent ;
le BO hôte a déjà des règles de visibilité pour les listes de Settings.
Tester le menu ouvert devant les éléments suivants.

### Modal

```svelte
<Modal
	open={editing !== null}
	title={t.edit}
	onClose={() => {
		editing = null;
	}}
>
	<form onsubmit={save}>
		<InputField id="name" label={t.name} bind:value={name} required />
		<Button
			type="button"
			variant="secondary"
			onclick={() => {
				editing = null;
			}}
		>
			{t.cancel}
		</Button>
		<Button type="submit" variant="success" loading={saving}>{t.save}</Button>
	</form>
</Modal>
```

| Prop       | Type                     | Comportement                                                             |
| ---------- | ------------------------ | ------------------------------------------------------------------------ |
| `open`     | `boolean` obligatoire    | Synchronise l'ouverture de `<dialog>` natif                              |
| `title`    | `string` obligatoire     | Titre relié au dialogue par `aria-labelledby`                            |
| `onClose`  | `() => void` obligatoire | Fermer via Échap ou bouton ✕ ; **remettre `open` à faux dans le parent** |
| `children` | `Snippet` obligatoire    | Contenu libre, formulaire inclus                                         |

Le composant ne soumet pas de formulaire, ne crée pas d'API
et ne choisit pas les traductions du module.

### Pagination

```svelte
<Pagination
	{page}
	{limit}
	total={filtered.length}
	{loading}
	onPageChange={(next) => {
		page = next;
	}}
	onLimitChange={(next) => {
		limit = next;
		page = 1;
	}}
/>
```

| Prop            | Type / défaut                           | Comportement                                    |
| --------------- | --------------------------------------- | ----------------------------------------------- |
| `page`          | `number` obligatoire                    | Index **commençant à 1**                        |
| `limit`         | `10 \| 20 \| 50 \| 100` / `20`          | Nombre de lignes par page                       |
| `total`         | `number` obligatoire                    | Taille de la liste filtrée, **avant découpage** |
| `loading`       | `boolean` / `false`                     | Verrouille les interactions                     |
| `onPageChange`  | `(page: number) => void` obligatoire    | Le parent met à jour son état                   |
| `onLimitChange` | `(limit: PageSize) => void` obligatoire | Le parent ajuste taille et page                 |

Ne pas cumuler une pagination autonome avec celle de `DataTable`
si ce dernier reçoit déjà sa prop `pagination`.

### DataTable

```svelte
<script lang="ts">
	import DataTable from '../../../../components/DataTable.svelte';
	import type { DataAction, DataColumn, SortOrder } from '../../../../components/data-table';
	import type { PageSize } from '../../../../components/pagination';

	type Row = { id: number; name: string; enabled: boolean };
	let rows = $state<Row[]>([]);
	let page = $state(1);
	let limit = $state<PageSize>(20);
	let sortOrder = $state<SortOrder>('asc');
	let busy = $state(false);

	const columns: DataColumn<Row>[] = [
		{ key: 'name', label: 'Nom', sortable: true },
		{ key: 'enabled', label: 'État', format: (_, row) => (row.enabled ? 'Actif' : 'Inactif') }
	];
	const actions: DataAction<Row>[] = [
		{
			key: 'toggle',
			label: (row) => (row.enabled ? 'Désactiver' : 'Activer'),
			variant: (row) => (row.enabled ? 'warning' : 'success'),
			disabled: () => busy,
			onClick: (row) => {
				void toggleFromApi(row);
			}
		}
	];

	// Exemple de logique métier à fournir par votre module.
	declare function toggleFromApi(row: Row): Promise<void>;

	const sorted = $derived(
		[...rows].sort((a, b) =>
			sortOrder === 'asc' ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name)
		)
	);
	const visible = $derived(sorted.slice((page - 1) * limit, page * limit));
</script>

<DataTable
	rows={visible}
	{columns}
	{actions}
	rowKey="id"
	loading={busy}
	sortKey="name"
	{sortOrder}
	onSortChange={(_, order) => {
		sortOrder = order;
		page = 1;
	}}
	pagination={{
		page,
		limit,
		total: rows.length,
		onPageChange: (next) => {
			page = next;
		},
		onLimitChange: (next) => {
			limit = next;
			page = 1;
		}
	}}
/>
```

L'exemple montre le **contrat des props**, pas un module prêt à exécuter :
`toggleFromApi` doit appeler l'API réelle de votre module puis remplacer la
ligne concernée en mémoire. Le tri est ici appliqué au tableau `sorted`
**avant** `slice` ; `DataTable` ne trie pas les données par magie.

| Prop             | Type / défaut                                                    | Comportement                                                |
| ---------------- | ---------------------------------------------------------------- | ----------------------------------------------------------- |
| `rows`           | `T[]` obligatoire                                                | **Lignes déjà préparées et paginées** par le parent         |
| `columns`        | `DataColumn<T>[]` obligatoire                                    | `key`, `label`, `sortable?`, `align?`, `format?(value,row)` |
| `actions`        | `DataAction<T>[]` / `[]`                                         | Actions déclaratives, boutons du Design System              |
| `filters`        | `DataFilter[]` / `[]`                                            | Filtres `search` ou `select`, non appliqués automatiquement |
| `filterValues`   | `Record<string,string>` / `{}`                                   | Valeurs contrôlées des filtres                              |
| `sortKey`        | `string \| null` / `null`                                        | Colonne triée pour l'affichage de l'indicateur              |
| `sortOrder`      | `"asc" \| "desc"` / `"asc"`                                      | Ordre sélectionné                                           |
| `pagination`     | `{ page, limit, total, onPageChange, onLimitChange }` facultatif | Affiche la pagination partagée                              |
| `loading`        | `boolean` / `false`                                              | Désactive tri, filtres et actions                           |
| `emptyMessage`   | `string` optionnel                                               | Message lorsque `rows` est vide                             |
| `rowKey`         | `string` / `"id"`                                                | Clé stable pour les lignes                                  |
| `onSortChange`   | `(key, order) => void` optionnel                                 | Signale la demande de tri ; le parent applique le tri       |
| `onFilterChange` | `(key, value) => void` optionnel                                 | Signale un changement ; le parent filtre les données        |

#### Détail de `DataAction<T>`

```ts
type DataAction<T extends object> = {
	key: string;
	label: string | ((row: T) => string);
	onClick: (row: T) => void;
	variant?: BoButtonVariant | ((row: T) => BoButtonVariant);
	disabled?: (row: T) => boolean;
};
```

Une action sans variante utilise `secondary` (neutre).
Une suppression doit déclarer `variant: 'danger'` ;
un toggle peut utiliser une fonction recevant la ligne.
Ne jamais interpréter les mots « supprimer », « désactiver » ou
leurs traductions pour décider de la couleur dans le composant.

#### Détail de `DataFilter` et `DataColumn`

```ts
type DataFilter = {
	key: string;
	label: string;
	type: 'search' | 'select';
	placeholder?: string;
	options?: { value: string; label: string }[];
};
type DataColumn<T extends object> = {
	key: string;
	label: string;
	sortable?: boolean;
	align?: 'left' | 'center' | 'right';
	format?: (value: unknown, row: T) => string;
};
```

Pour un filtre `select`, `DataTable` utilise le `Dropdown` hôte,
mais le tableau ne fait **pas** de requête API à votre place.
`format` retourne une chaîne, pas du HTML arbitraire. Le parent
conserve la responsabilité de la sécurité, du filtrage, du tri,
de la pagination et des mises à jour locales après sauvegarde.

## 4. Layout et CSS dans une page de module

```svelte
<div class="module-page">
	<header class="page-heading">
		<h1>{t.heading}</h1>
		<Button variant="secondary" onclick={refresh}>{t.refresh}</Button>
	</header>
	<section class="panel">
		<h2>{t.list}</h2>
		<!-- Composants natifs ici -->
	</section>
</div>

<style>
	.module-page {
		max-width: 1200px;
		margin: auto;
		display: grid;
		gap: 20px;
	}
	.page-heading {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
	}
	.panel {
		background: var(--bo-surface);
		color: var(--bo-text);
		border: 1px solid var(--bo-border);
		border-radius: 14px;
		padding: 24px;
		min-width: 0;
	}
</style>
```

`.panel` et `.page-heading` sont des **conventions de page** présentes
dans les modules, pas des composants Svelte ni des classes dotées de
props. `.bo-button-*`, `.bo-dropdown__*` et `.bo-data-table-*` sont
des classes **internes aux composants** : ne pas les copier dans les
pages pour inventer des variantes. Seules les variables CSS sémantiques
et les props publiques constituent le contrat réutilisable.

Les nouvelles pages utilisent `--bo-surface`, jamais `#fff` en dur :
sinon panneaux blancs et textes clairs se mélangent en mode sombre
lorsqu'un module et l'hôte n'ont pas la même version.

## 5. Checklist avant une PR de module

- Le module importe les **composants hôtes** et ne les duplique pas.
- L'action principale est `primary`, la validation `success`, la suppression
  `danger`, la désactivation réversible `warning` ; les actions neutres
  restent `secondary`. Un bouton `disabled` reste gris.
- `Button` a `type="button"` par défaut ; les vrais formulaires utilisent
  `type="submit"` et `onsubmit` avec `event.preventDefault()`.
- Les couleurs suivent des variables CSS, testées en **clair et sombre**,
  y compris menu `Dropdown` dans une modale et un accordéon.
- L'API et les ACL du module restent côté Symfony, les interactions utilisent
  le client `boApi`, jamais un `fetch` libre contournant la session.
- Tous les textes affichés viennent des **traductions du module**.
- La page utilise des éléments accessibles : labels, focus, clavier,
  états lisibles sans dépendre uniquement de la couleur.
- Le tri, le filtrage et le découpage des lignes sont effectués par le parent.
- Vérifier les vues et les interactions dans les deux thèmes.

### Sources du contrat

- `src/lib/components/{Button,Alert,InputField,Dropdown,Modal,DataTable,Pagination}.svelte`
- `src/lib/components/{button,data-table,pagination,dropdown}.ts`
- `src/app.css`, pour les jetons clair/sombre et les variantes
- [Sources du BO](https://github.com/Symsvel-Framework/symsvel-bo)
- [Contrat de synchronisation des modules](https://github.com/Symsvel-Framework/symsvel-tooling/blob/main/docs/modules/contrat.md)

### PasswordFeedback

Les formulaires de choix d'un nouveau mot de passe importent `passwordStrength` et `PasswordFeedback.svelte` depuis `lib/password/` (chemin relatif adapté à la profondeur du module). Le composant reçoit `{password}`, affiche cinq critères FR/EN rouges ou verts avec un symbole textuel, puis une jauge indicative accessible. Le résultat `valid` exige 12 points de code Unicode minimum, une majuscule, une minuscule, un chiffre et un signe de ponctuation ou symbole. Le plafond de 1024 octets UTF-8 et l'absence de NUL restent des garde-fous. Cette validation d'interface ne remplace jamais la politique Auth côté serveur. Les mots de passe existants ne sont pas soumis à ces critères lors de la connexion.

## Socle graphique neutre / Neutral visual foundation (13/12/2026)

FR : le BO hôte adopte une base neutre inspirée du BO Brio : fond clair chaud, surfaces blanches, sidebar noire, action primaire noire en clair et claire en sombre. Les couleurs de statut restent sémantiques. Les jetons `--bo-radius-control` (4 px) et `--bo-radius-surface` (6 px) définissent la géométrie des primitives natives. Les tableaux privilégient une surface uniforme, un en-tête discret et un survol visible. La préférence de thème, les API de composants, les ACL, les traductions et la navigation restent inchangées. Aucun thème par projet ni nouvelle dépendance. Ce premier lot ne remplace pas les styles propres à chaque module ; leur qualification visuelle et les CT locaux restent nécessaires.

EN: the host BO adopts a neutral Brio-inspired foundation: warm light background, white surfaces, black sidebar, black primary action in light mode and light primary action in dark mode. Status colours retain their semantic meaning. The `--bo-radius-control` (4 px) and `--bo-radius-surface` (6 px) tokens define native primitive geometry. Tables use a uniform surface, discreet headers and visible hover states. Theme preference, component APIs, ACLs, translations and navigation are unchanged. No per-project theme or new dependency. This first increment does not replace module-specific styling; visual qualification and local crash tests are still required.

## Hiérarchie des écrans BO / BO screen hierarchy

FR : la connexion adopte la composition Brio à deux zones (identité du projet sur fond noir, formulaire sur la surface du thème), empilées sous 900 px. Les autres écrans publics conservent leur carte native. La navigation native active utilise un fond blanc et un texte noir, indépendamment du thème, sans changer les ACL ni Menus. La topbar mesure 78 px, le contenu est limité à 1500 px et le tableau de bord est aligné à gauche. Aucun nouveau libellé, aucune nouvelle requête ni dépendance. Le branding public continue d'utiliser le nom fourni par Back avec repli SymSvel ; le logo image reste à qualifier séparément. Tests navigateur de composition mobile/desktop et du shell ; CT et vérification visuelle réelle restent nécessaires.

EN: sign-in uses the two-area Brio composition (project identity on a black background, form on the theme surface), stacked below 900 px. Other public screens retain their native card. Active native navigation uses a white background and black text in both themes without changing ACL or Menus behavior. The top bar is 78 px, content is limited to 1500 px and the dashboard is left-aligned. No new label, request or dependency. Public branding still uses the name provided by Back with SymSvel fallback; image branding remains a separate qualification. Browser tests cover desktop/mobile composition and the shell; local crash tests and real visual review are still required.

## Navigation responsive / Responsive navigation

FR : sous 900 px inclus, la sidebar native est masquée par défaut et s'ouvre depuis la topbar, sur toute la largeur sous celle-ci. Une seule arborescence est montée, y compris si Menus est installé. Le bouton réutilise la traduction native `bo.system.shell.navigation` (FR/EN et fallback EN), expose aria-expanded et aria-controls ; le focus entre dans la sidebar à l'ouverture, Échap le rend au bouton. Le contenu principal est inerte pendant l'ouverture ; la navigation, le retour au format desktop et l'ouverture du compte ou des alertes referment la sidebar. Les styles hôtes traitent aria-current comme l'ancienne classe active et harmonisent les groupes de Menus uniquement pour shell.sidebar. Aucun changement de droits, de composition des menus, de persistance des groupes ou de transport. Les tests navigateur qualifient clavier, redimensionnement, FR/EN, fallback EN et navigation via Menus réel ; CT sur appareils réels requis.

EN: at widths up to 900 px, the native sidebar is hidden by default and opens from the top bar, occupying the full width below it. A single navigation tree remains mounted, including when Menus is installed. The toggle reuses the native `bo.system.shell.navigation` translation (FR/EN with EN fallback) and exposes aria-expanded and aria-controls; focus enters the sidebar when opened, and Escape restores it to the toggle. Main content is inert while open; navigation, desktop resizing and opening the account or alerts close the sidebar. Host styles treat aria-current like the existing active class and harmonize Menus groups only for shell.sidebar. Permissions, menu composition, group persistence and transport remain unchanged. Browser tests qualify keyboard, resize, FR/EN, EN fallback and actual Menus navigation; local real-device crash tests are required.

## Primitives de formulaire / Form primitives

FR : les champs InputField, Dropdown, la recherche DataTable et le formulaire de connexion partagent une hauteur minimale de 44 px (`--bo-control-height`) et les jetons de surface et de rayon du BO. Les libellés natifs sont compacts, sans imposer de transformation globale aux libellés métier des modules. Les filtres passent en colonne sous 600 px ; les tableaux conservent leur défilement horizontal. Les variantes sémantiques et les boutons compacts sont préservés (actions de tableau à 36 px minimum, 44 px sur pointeur tactile). Le menu de compte ne surcharge plus les boutons internes du Dropdown. Le bandeau de langues perd son ombre, le dialogue HTML natif et le WYSIWYG suivent les rayons communs. Les drawers gardent leur largeur et leur fonctionnement ; la modale centrée atteint 600 px. Aucun changement de props, de libellé, d'ACL ni de traitement éditorial. Tests de styles calculés clair/sombre et sélection contrôlée ; contrôle du Dropdown dans le vrai shell et des modales existantes. Validation visuelle réelle et CT requis.

EN: InputField, Dropdown, DataTable search and sign-in controls share a 44 px minimum height (`--bo-control-height`) and host surface/radius tokens. Native labels are compact without applying a global transformation to module business labels. Filters stack below 600 px and tables retain horizontal scrolling. Semantic variants and compact buttons remain (table actions at least 36 px, 44 px on coarse pointers). Account-menu styles no longer override internal Dropdown buttons. The language banner drops its shadow; the native HTML dialog and WYSIWYG use shared radii. Drawers retain their width and behavior; centered dialogs reach 600 px. No changes to props, labels, ACLs or editorial processing. Computed light/dark style and controlled-selection tests, actual shell Dropdown and existing modal coverage. Real visual validation and local crash tests required.

## Logo projet BO / BO project logo

FR : le seul élément graphique personnalisable de ce lot est le logo. Dans le projet applicatif, ajouter un fichier PNG transparent, lisible sur fond noir, à `bo/src/lib/project-brand/logo.png` (sans lien symbolique), le versionner dans le dépôt du projet et reconstruire le BO. Ce chemin est réservé au projet : aucun logo natif n'y est distribué. Vite intègre l'image au build statique par un glob exact optionnel ; sans fichier ou en cas d'erreur d'image, le nom public existant est affiché. Le composant interne ProjectBrand est partagé entre la connexion et la sidebar. Le texte alternatif provient du nom public validé ; aucune chaîne, palette, URL distante, dépendance ni requête API supplémentaire. La page maintenance conserve son identité locale indépendante. Les mises à jour natives préservent les fichiers locaux non gérés selon le plan Tooling existant ; le CT doit vérifier que le logo reste présent après `symsvel update bo` et dans le build déployé. La CI teste le squelette sans logo puis un build avec un PNG synthétique non distribué et la retombée sur le nom en cas d'erreur.

EN: the sole customizable visual element in this increment is the logo. In the application project, add a transparent PNG readable on a black background at `bo/src/lib/project-brand/logo.png` (no symlink), track it in the project's repository and rebuild the BO. This path is reserved for the project: no native logo is shipped there. Vite includes the image in the static build through an exact optional glob; when absent or on image error, the existing public name is displayed. The internal ProjectBrand component is shared by sign-in and sidebar. Alternative text uses the validated public name; no extra label, palette, remote URL, dependency or API request. Maintenance retains its independent local identity. Native updates preserve unmanaged local files under the existing Tooling plan; local crash tests must verify preservation after `symsvel update bo` and in the deployed build. CI tests the skeleton without a logo and then a build with a synthetic, non-distributed PNG and fallback to the name on image error.

FR : le sélecteur d'apparence natif est accessible directement dans la topbar, à côté du compte, y compris sur mobile. Les trois choix Système/Clair/Sombre et leur stockage existant sont conservés sans nouvelle préférence. Les icônes sont décoratives et les libellés existants FR/EN avec fallback EN sont réutilisés. Tests de bascule, persistance après rechargement et fallback EN. EN: the native appearance selector is directly available in the top bar next to the account, including on mobile. System/Light/Dark and existing storage are preserved without adding a preference. Icons are decorative and existing FR/EN labels with EN fallback are reused. Browser checks cover switching, reload persistence and EN fallback.
