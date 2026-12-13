<script lang="ts">
	import { ApiError } from '../../lib/api/client';
	import { getProjectBrand } from '../../lib/branding';
	import ProjectBrand from '../../lib/components/ProjectBrand.svelte';
	import { loginBo, SecondFactorRequired } from '../../lib/api/session';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { uiLanguage } from '../../lib/api/locales';
	import { generatedTranslation } from '../../lib/i18n/generated-translations';

	// Auth owns the sign-in dictionary; the host also works before module assembly.
	const copy = {
		fr: {
			title: 'Connexion',
			intro: 'Connectez-vous à l’administration.',
			email: 'Adresse e-mail',
			password: 'Mot de passe',
			busy: 'Connexion…',
			submit: 'Se connecter',
			invalidCredentials: 'Identifiants incorrects.',
			failure: 'Connexion impossible pour le moment.'
		},
		en: {
			title: 'Sign in',
			intro: 'Sign in to the administration area.',
			email: 'Email address',
			password: 'Password',
			busy: 'Signing in…',
			submit: 'Sign in',
			invalidCredentials: 'Invalid credentials.',
			failure: 'Sign-in currently unavailable.'
		}
	};
	const language = $derived(
		$uiLanguage?.trim().toLowerCase().replace(/_/g, '-').split('-')[0] === 'fr' ? 'fr' : 'en'
	);
	const t = $derived(
		Object.fromEntries(
			Object.entries(copy[language]).map(([key, fallback]) => [
				key,
				generatedTranslation($uiLanguage, `bo.auth.signIn.${key}`) ?? fallback
			])
		) as typeof copy.en
	);

	const brandName = getProjectBrand();
	let email = $state('');
	let password = $state('');
	let loading = $state(false);
	let error = $state('');

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (loading) return;
		loading = true;
		error = '';
		try {
			await loginBo(email, password);
			password = '';
			await goto(resolve('/dashboard'), { replaceState: true });
		} catch (cause) {
			if (cause instanceof SecondFactorRequired) {
				password = '';
				// Dynamically supplied by the optional TwoFactor module.
				// eslint-disable-next-line svelte/no-navigation-without-resolve
				await goto(resolve('/').replace(/\/$/, '') + '/two-factor');
				return;
			}

			error = cause instanceof ApiError && cause.status === 401 ? t.invalidCredentials : t.failure;
		} finally {
			loading = false;
		}
	}
</script>

<svelte:head>
	<title>{t.title} | {$brandName} BO</title>
</svelte:head>

<main class="auth-shell bo-login-shell">
	<header class="bo-login-brand"><ProjectBrand name={$brandName} /><span>BO</span></header>
	<section class="auth-card" aria-labelledby="login-title">
		<h1 id="login-title">{t.title}</h1>
		<p>{t.intro}</p>
		{#if error}<div class="alert" role="alert">{error}</div>{/if}
		<form class="form" onsubmit={submit}>
			<label for="email">{t.email}</label>
			<input id="email" type="email" autocomplete="username" bind:value={email} required />
			<label for="password">{t.password}</label>
			<input
				id="password"
				type="password"
				autocomplete="current-password"
				bind:value={password}
				required
			/>
			<button type="submit" disabled={loading}>{loading ? t.busy : t.submit}</button>
		</form>
	</section>
</main>
