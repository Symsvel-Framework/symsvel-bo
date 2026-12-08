import { describe, expect, it } from 'vitest';
import { menuLocale } from './menu-locale';

describe('Menu locale', () => {
	it('uses the normalized UI ISO code outside editorial pages', () => {
		expect(menuLocale('fr-FR')).toBe('fr');
		expect(menuLocale('EN_gb')).toBe('en');
		expect(menuLocale('abcd')).toBe('abcd');
		expect(menuLocale('invalid locale')).toBe('');
	});
	it('honors an explicit editorial language without fallback', () => {
		expect(menuLocale('en-US', 'fr')).toBe('fr');
		expect(menuLocale('fr-FR', 'en-US')).toBe('');
	});
});
