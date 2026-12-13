<script lang="ts">
	import { onMount, setContext, tick, type Component, type Snippet } from 'svelte';
	import { afterNavigate, goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { Path } from '$app/types';
	import { uiLanguage } from '../api/locales';
	import { menuLocale } from '../menu-locale';
	import { maintenanceState } from '../api/maintenance';
	import { boApi, currentBo, logoutBo, type BoIdentity } from '../api/session';
	import {
		availableBoNavigation,
		availableBoSystemAlerts,
		declaredBoNavigation,
		type BoNavigationItem,
		type BoSystemAlert
	} from '../bo/navigation';
	import { boShellKey, type BoShellContext } from '../bo/context';
	import { generatedTranslation } from '../i18n/generated-translations';
	import Dropdown from './Dropdown.svelte';
	import { getProjectBrand } from '../branding';
	import ProjectBrand from './ProjectBrand.svelte';
	import {
		isBoThemePreference,
		readBoThemePreference,
		saveBoThemePreference,
		type BoThemePreference
	} from '../theme/bo-theme';

	let { children }: { children: Snippet } = $props();
	// Exact native glob: the skeleton builds before the optional module is assembled.
	const MenuOutlet = import.meta.glob<
		Component<{
			locale: string;
			placement: string;
			actorId: number;
			revision: number;
			allowedPaths: readonly string[];
			nativeEntries?: readonly { path: string; label: string; key?: string }[];
			fallback?: Snippet;
		}>
	>('../modules/menus/AuthenticatedMenuOutlet.svelte', { eager: true, import: 'default' })[
		'../modules/menus/AuthenticatedMenuOutlet.svelte'
	];
	let identity = $state<BoIdentity | null>(null);
	let menuRevision = $state(0);
	let modules = $state<BoNavigationItem[]>([]);
	let alerts = $state<BoSystemAlert[]>([]);
	let modulesPending = $state(true);
	let menuOpen = $state(false);
	let alertsOpen = $state(false);
	let sidebarOpen = $state(false);
	let sidebar = $state<HTMLElement>();
	let sidebarToggle = $state<HTMLButtonElement>();
	let themePreference = $state<BoThemePreference>('system');
	const brandName = getProjectBrand();
	const detectedModules = declaredBoNavigation().length;
	const language = $derived(
		($uiLanguage ?? 'en').trim().toLowerCase().replace(/_/g, '-').split('-')[0] === 'fr'
			? 'fr'
			: 'en'
	);
	const allowedPaths = $derived(modules.map((module) => module.path));
	const nativeEntries = $derived(
		modules.map((module) => ({
			path: module.path,
			label: module.label[language],
			key: module.action === 'list' ? 'native.' + module.resource : undefined
		}))
	);
	const editorialLocale = $derived(menuLocale($uiLanguage ?? language));
	const configuredMenusEnabled = $derived($maintenanceState !== 'functional');
	const copy = {
		fr: {
			dashboard: 'Tableau de bord',
			modules: 'Modules',
			navigation: 'Navigation principale',
			account: 'Menu administrateur',
			profile: 'Mon profil',
			documentation: 'Documentation',
			administrator: 'Administrateur',
			logout: 'Déconnexion',
			alerts: 'Alertes système',
			checking: 'Vérification de la session…',
			loading: 'Chargement des modules autorisés…',
			theme: 'Apparence',
			themeSystem: 'Système',
			themeLight: 'Clair',
			themeDark: 'Sombre'
		},
		en: {
			dashboard: 'Dashboard',
			modules: 'Modules',
			navigation: 'Main navigation',
			account: 'Administrator menu',
			profile: 'My profile',
			documentation: 'Documentation',
			administrator: 'Administrator',
			logout: 'Log out',
			alerts: 'System alerts',
			checking: 'Checking session…',
			loading: 'Checking permitted modules…',
			theme: 'Appearance',
			themeSystem: 'System',
			themeLight: 'Light',
			themeDark: 'Dark'
		}
	};
	const t = $derived(
		Object.fromEntries(
			Object.entries(copy[language]).map(([key, fallback]) => {
				const path =
					key === 'logout' || key === 'checking'
						? `bo.auth.session.${key}`
						: key === 'administrator'
							? 'bo.admins.account.administrator'
							: key === 'profile'
								? 'bo.admins.profile.title'
								: `bo.system.shell.${key}`;
				return [key, generatedTranslation($uiLanguage, path) ?? fallback];
			})
		) as typeof copy.fr
	);

	setContext<BoShellContext>(boShellKey, {
		get identity() {
			return identity;
		},
		get modules() {
			return modules;
		},
		get modulesPending() {
			return modulesPending;
		},
		get detectedModules() {
			return detectedModules;
		}
	});

	afterNavigate(() => {
		sidebarOpen = false;
	});

	onMount(() => {
		let mounted = true;
		const mobile = window.matchMedia('(max-width: 900px)');
		const resetSidebar = () => {
			if (!mobile.matches) sidebarOpen = false;
		};
		mobile.addEventListener('change', resetSidebar);
		let navigationRevision = 0;
		themePreference = readBoThemePreference();
		const onThemeStorage = () => {
			themePreference = readBoThemePreference();
		};
		window.addEventListener('storage', onThemeStorage);
		// Refresh module alerts after a settings change, without remounting the BO.
		const refreshAlerts = (): void => {
			if (!mounted || !identity) return;
			void availableBoSystemAlerts(modules, boApi).then((found) => {
				if (mounted && identity) alerts = found;
			});
		};
		window.addEventListener('symsvel:alerts-changed', refreshAlerts);
		const refreshNavigation = (): void => {
			if (!mounted || !identity) return;
			const revision = ++navigationRevision;
			void availableBoNavigation(declaredBoNavigation(), (path) => boApi(path)).then((allowed) => {
				if (!mounted || !identity || revision !== navigationRevision) return;
				modules = allowed;
				menuRevision += 1;
				modulesPending = false;
				refreshAlerts();
			});
		};
		window.addEventListener('symsvel:navigation-changed', refreshNavigation);
		void currentBo()
			.then(async (result) => {
				if (!mounted) return;
				if (!result) {
					await goto(resolve('/login'), { replaceState: true });
					return;
				}
				identity = result;
				const revision = ++navigationRevision;
				const allowed = await availableBoNavigation(declaredBoNavigation(), (path) => boApi(path));
				if (!mounted || revision !== navigationRevision) return;
				modules = allowed;
				menuRevision += 1;
				modulesPending = false;
				refreshAlerts();
			})
			.catch(() => {
				if (mounted) void goto(resolve('/login'), { replaceState: true });
			});
		return () => {
			mounted = false;
			mobile.removeEventListener('change', resetSidebar);
			window.removeEventListener('symsvel:alerts-changed', refreshAlerts);
			window.removeEventListener('symsvel:navigation-changed', refreshNavigation);
			window.removeEventListener('storage', onThemeStorage);
		};
	});

	async function toggleSidebar(): Promise<void> {
		if (sidebarOpen) {
			closeSidebar();
			return;
		}
		menuOpen = false;
		alertsOpen = false;
		sidebarOpen = true;
		await tick();
		if (sidebarOpen) sidebar?.querySelector<HTMLAnchorElement>('a')?.focus();
	}

	function closeSidebar(restoreFocus = true): void {
		if (!sidebarOpen) return;
		sidebarOpen = false;
		if (restoreFocus) sidebarToggle?.focus();
	}

	function active(path: string): boolean {
		return page.url.pathname === path || page.url.pathname.startsWith(path + '/');
	}

	async function logout(): Promise<void> {
		menuOpen = false;
		alertsOpen = false;
		identity = null;
		await logoutBo();
		await goto(resolve('/login'), { replaceState: true });
	}
</script>

<svelte:window
	onkeydown={(event) => {
		if (event.key === 'Escape') {
			closeSidebar();
			menuOpen = false;
			alertsOpen = false;
		}
	}}
/>

{#if identity}
	<div class="bo-shell">
		<aside id="bo-sidebar" class="bo-sidebar" class:open={sidebarOpen} bind:this={sidebar}>
			<a class="bo-brand" href={resolve('/dashboard')}>
				<ProjectBrand name={$brandName} /><span>BO</span>
			</a>
			<nav class="bo-nav" aria-label={t.navigation}>
				<a
					class:active={active('/dashboard')}
					aria-current={active('/dashboard') ? 'page' : undefined}
					href={resolve('/dashboard')}
				>
					{t.dashboard}
				</a>
			</nav>
			{#snippet nativeModules()}
				<nav class="bo-nav" aria-label={t.modules}>
					{#if modules.length > 0}
						<div class="bo-nav-section">
							<span>{t.modules}</span>
							{#each modules as module (module.path)}
								<a
									class:active={active(module.path)}
									aria-current={active(module.path) ? 'page' : undefined}
									href={resolve(module.path.slice(1) as Path)}
								>
									{module.label[language]}
								</a>
							{/each}
						</div>
					{:else if modulesPending}
						<p class="bo-nav-loading" role="status">{t.loading}</p>
					{/if}
				</nav>
			{/snippet}
			{#if MenuOutlet && configuredMenusEnabled && !modulesPending}
				<div class="bo-nav">
					<MenuOutlet
						locale={editorialLocale}
						placement="shell.sidebar"
						actorId={identity.id}
						revision={menuRevision}
						{allowedPaths}
						{nativeEntries}
						fallback={nativeModules}
					/>
				</div>
			{:else}
				{@render nativeModules()}
			{/if}
		</aside>
		<div class="bo-main">
			<header class="bo-topbar">
				<button
					class="bo-sidebar-toggle"
					type="button"
					aria-label={t.navigation}
					aria-controls="bo-sidebar"
					aria-expanded={sidebarOpen}
					bind:this={sidebarToggle}
					onclick={toggleSidebar}
				>
					<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
						{#if sidebarOpen}
							<path d="M6 6l12 12M18 6L6 18" />
						{:else}
							<path d="M4 6h16M4 12h16M4 18h16" />
						{/if}
					</svg>
				</button>
				<div class="bo-system-alerts">
					{#if alerts.length > 0}
						<button
							class="bo-alert-trigger"
							type="button"
							aria-label={t.alerts + ': ' + alerts.length}
							aria-expanded={alertsOpen}
							onclick={() => {
								closeSidebar(false);
								alertsOpen = !alertsOpen;
								menuOpen = false;
							}}
						>
							<span aria-hidden="true">⚠</span> <span>{alerts.length}</span>
						</button>
						{#if alertsOpen}
							<div class="bo-alert-panel" aria-label={t.alerts}>
								<strong>{t.alerts}</strong>
								{#each alerts as alert (alert.id)}
									<a
										href={resolve(alert.path.slice(1) as Path)}
										onclick={() => (alertsOpen = false)}
									>
										{alert.message[language]}
									</a>
								{/each}
							</div>
						{/if}
					{/if}
				</div>
				<div class="bo-account">
					<span>{t.administrator} #{identity.id}</span>
					<button
						class="bo-avatar"
						type="button"
						aria-label={t.account}
						aria-expanded={menuOpen}
						onclick={() => {
							closeSidebar(false);
							menuOpen = !menuOpen;
							alertsOpen = false;
						}}
					>
						A
					</button>
					{#if menuOpen}
						<div class="bo-account-menu" aria-label={t.account}>
							<strong>{t.administrator} #{identity.id}</strong>
							<a
								class="bo-profile-link"
								href={resolve('/profile' as Path)}
								onclick={() => (menuOpen = false)}
							>
								{t.profile}
							</a>
							<a
								class="bo-profile-link"
								href={resolve('/documentation' as Path)}
								onclick={() => (menuOpen = false)}
							>
								{t.documentation}
							</a>
							<div class="bo-theme-choice">
								<span>{t.theme}</span>
								<Dropdown
									value={themePreference}
									label={t.theme}
									options={[
										{ value: 'system', label: t.themeSystem },
										{ value: 'light', label: t.themeLight },
										{ value: 'dark', label: t.themeDark }
									]}
									onChange={(choice) => {
										if (!isBoThemePreference(choice)) return;
										themePreference = choice;
										saveBoThemePreference(choice);
									}}
								/>
							</div>
							<button type="button" onclick={logout}>{t.logout}</button>
						</div>
					{/if}
				</div>
			</header>
			<main class="bo-content" inert={sidebarOpen}>{@render children()}</main>
		</div>
	</div>
{:else}
	<main class="auth-shell"><p role="status">{t.checking}</p></main>
{/if}
