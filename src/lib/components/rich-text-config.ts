import { generatedTranslation } from '../i18n/generated-translations';
import { normalizeLanguage } from '../api/locales';

export const richTextFormats = [
	['strong', 'bold', 'B'],
	['em', 'italic', 'I'],
	['u', 'underline', 'U'],
	['p', 'paragraph', '¶'],
	['h2', 'heading2', 'H2'],
	['h3', 'heading3', 'H3'],
	['h4', 'heading4', 'H4'],
	['ul', 'bulletList', '• ≡'],
	['ol', 'numberedList', '1 ≡'],
	['blockquote', 'quote', '❝'],
	['code', 'code', '</>']
] as const;
export type RichTextFormat = (typeof richTextFormats)[number][0];
export type EditorialStyle = {
	className: string;
	label: { fr: string; en: string };
	labelKey?: string;
};
export type RichTextEditorConfig = {
	formats?: readonly RichTextFormat[];
	textColor?: boolean;
	backgroundColor?: boolean;
	styles?: readonly EditorialStyle[];
};

export const validEditorialClass = (value: string): boolean =>
	/^editorial-[a-z0-9][a-z0-9-]{0,62}$/.test(value) && !/[\r\n]/.test(value);
export const validEditorialColor = (value: string): boolean =>
	/^#[a-fA-F0-9]{6}$/.test(value) && value.length === 7;

export function resolveEditorConfig(config: RichTextEditorConfig = {}) {
	return {
		formats: richTextFormats.filter(
			([tag]) => config.formats === undefined || config.formats.includes(tag)
		),
		textColor: config.textColor === true,
		backgroundColor: config.backgroundColor === true,
		styles: (config.styles ?? [])
			.filter(
				(item) =>
					validEditorialClass(item.className) && item.label.fr.trim() && item.label.en.trim()
			)
			.filter(
				(item, index, list) =>
					list.findIndex((other) => other.className === item.className) === index
			)
	};
}

export function editorialStyleLabel(style: EditorialStyle, language: string | null): string {
	const fallback =
		normalizeLanguage(language)?.split('-')[0] === 'fr' ? style.label.fr : style.label.en;
	return (style.labelKey ? generatedTranslation(language, style.labelKey) : null) ?? fallback;
}

// Project-owned optional files: no native source is distributed at these exact paths.
export const projectEditorConfig =
	import.meta.glob<RichTextEditorConfig>('../project-editor/editor.config.ts', {
		eager: true,
		import: 'default'
	})['../project-editor/editor.config.ts'] ?? {};
import.meta.glob('../project-editor/editor.css', { eager: true });
