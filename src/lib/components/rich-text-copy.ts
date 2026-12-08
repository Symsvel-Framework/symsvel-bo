import { generatedTranslation } from '../i18n/generated-translations';
import { normalizeLanguage } from '../api/locales';
import fr from '../translations/system/fr';
import en from '../translations/system/en';

type Key = keyof typeof en.richText;
const dictionaries: Record<string, Readonly<Record<Key, string>>> = {
	fr: fr.richText,
	en: en.richText
};
export function richTextCopy(language: string | null | undefined): Record<Key, string> {
	const base = dictionaries[normalizeLanguage(language)?.split('-')[0] ?? ''];
	return Object.fromEntries(
		(Object.keys(en.richText) as Key[]).map((key) => [
			key,
			generatedTranslation(language, 'bo.system.richText.' + key) ?? base?.[key] ?? en.richText[key]
		])
	) as Record<Key, string>;
}
