/** Select an exact editorial language; never substitute another publication. */
export function menuLocale(language: string, editorialLocale?: string): string {
	const candidate =
		editorialLocale ?? language.trim().toLowerCase().replace(/_/g, '-').split('-')[0];
	return /^[a-z]{2,4}$/.test(candidate) ? candidate : '';
}
