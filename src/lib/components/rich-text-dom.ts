// The editor's live DOM never contains an actual href, external resource or arbitrary attribute.
// The detached template parser is inert; allowed nodes are reconstructed individually.
import { validEditorialClass, validEditorialColor, type RichTextFormat } from './rich-text-config';
const tags = new Set([
	'p',
	'br',
	'strong',
	'b',
	'em',
	'i',
	'u',
	'ul',
	'ol',
	'li',
	'blockquote',
	'h2',
	'h3',
	'h4',
	'pre',
	'code',
	'hr',
	'a',
	'span'
]);
const blockTags = new Set(['p', 'ul', 'ol', 'li', 'blockquote', 'h2', 'h3', 'h4', 'pre', 'hr']);
const classTags = new Set(['span', 'p', 'h2', 'h3', 'h4', 'blockquote', 'ul', 'ol', 'li', 'pre']);
function canonicalClass(value: string): string | null {
	if (value.length > 512) return null;
	const classes = value.split(/[ \t\r\n\f]+/).filter(Boolean);
	if (!classes.length || classes.length > 8 || !classes.every(validEditorialClass)) return null;
	return [...new Set(classes)].join(' ');
}
function canonicalStyle(value: string): string | null {
	if (value.length > 128) return null;
	const parts = value
		.replace(/^[ \t\r\n\f]+|[ \t\r\n\f]+$/g, '')
		.replace(/;+$/, '')
		.split(';');
	const colors = new Map<string, string>();
	for (const part of parts) {
		const match =
			/^[ \t\r\n\f]*(color|background-color)[ \t\r\n\f]*:[ \t\r\n\f]*(#[a-fA-F0-9]{6})[ \t\r\n\f]*$/.exec(
				part
			);
		if (!match || match[0] !== part || colors.has(match[1])) return null;
		colors.set(match[1], match[2].toLowerCase());
	}
	return (
		['color', 'background-color']
			.filter((key) => colors.has(key))
			.map((key) => key + ': ' + colors.get(key))
			.join('; ') || null
	);
}
export type EditorialPresentation =
	{ property: 'color' | 'background-color'; value: string } | { property: 'class'; value: string };

function validHref(value: string): boolean {
	// Reject ASCII control characters, spaces, DEL and backslashes before URL parsing.
	for (let index = 0; index < value.length; index++) {
		const code = value.charCodeAt(index);
		if (code <= 32 || code === 127 || code === 92) return false;
	}
	if (/^mailto:/i.test(value)) return value.length > 7 && !/%0[ad]/i.test(value);
	if (!/^https?:\/\//i.test(value)) return false;
	try {
		const url = new URL(value);
		return Boolean(url.hostname) && !url.username && !url.password;
	} catch {
		return false;
	}
}

function copyNode(doc: Document, node: Node, toEditor: boolean): Node | null {
	if (node.nodeType === Node.TEXT_NODE) return doc.createTextNode(node.textContent ?? '');
	if (
		!(node instanceof Element) ||
		node.namespaceURI !== 'http://www.w3.org/1999/xhtml' ||
		!tags.has(node.localName)
	)
		return null;
	const tag = node.localName;
	const out = doc.createElement(tag);
	const hrefKey = toEditor ? 'href' : 'data-editorial-href';
	for (const attr of Array.from(node.attributes)) {
		if (tag === 'a' && (attr.name === hrefKey || attr.name === 'title')) continue;
		const safe =
			attr.name === 'class' && classTags.has(tag)
				? canonicalClass(attr.value)
				: attr.name === 'style' && tag === 'span'
					? canonicalStyle(attr.value)
					: null;
		if (safe === null) return null;
		out.setAttribute(attr.name, safe);
	}
	if (tag === 'a') {
		const href = node.getAttribute(hrefKey);
		if (href === null || !validHref(href)) return null;
		out.setAttribute(toEditor ? 'data-editorial-href' : 'href', href);
		const title = node.getAttribute('title');
		if (title !== null) out.setAttribute('title', title);
	}
	for (const child of Array.from(node.childNodes)) {
		const safe = copyNode(doc, child, toEditor);
		if (safe === null) return null;
		out.append(safe);
	}
	return out;
}

function copyChildren(
	doc: Document,
	parent: ParentNode,
	toEditor: boolean
): DocumentFragment | null {
	const result = doc.createDocumentFragment();
	for (const child of Array.from(parent.childNodes)) {
		const safe = copyNode(doc, child, toEditor);
		if (safe === null) return null;
		result.append(safe);
	}
	return result;
}

export function sourceToEditor(doc: Document, source: string): DocumentFragment | null {
	if (new TextEncoder().encode(source).length > 20000) return null;
	if (/<!|<\s*\/?\s*(?:html|head|body)\b|<\?|{%|{#/i.test(source)) return null;
	const template = doc.createElement('template');
	template.innerHTML = source;
	return copyChildren(doc, template.content, true);
}

/** The Svelte action owns this empty editor subtree; no declarative children are mounted here. */
export function replaceEditorContent(root: HTMLElement, source: string): boolean {
	const safe = sourceToEditor(root.ownerDocument, source);
	root.replaceChildren(...(safe ? [safe] : []));
	return safe !== null;
}

export function editorToSource(root: HTMLElement): string | null {
	const doc = root.ownerDocument;
	const result = copyChildren(doc, root, false);
	if (result === null) return null;
	const template = doc.createElement('template');
	template.content.append(result);
	return template.innerHTML;
}

export function rangeInside(root: HTMLElement, range: Range): boolean {
	return root.contains(range.startContainer) && root.contains(range.endContainer);
}

export function insertFragment(
	root: HTMLElement,
	range: Range,
	fragment: DocumentFragment
): Range | null {
	if (!rangeInside(root, range)) return null;
	const last = fragment.lastChild;
	if (last === null) return range;
	range.deleteContents();
	range.insertNode(fragment);
	range.setStartAfter(last);
	range.collapse(true);
	return range;
}

/** Wrap an inline selection only. Refuse cross-block/link selections rather than damage markup. */
export function formatSelection(
	root: HTMLElement,
	range: Range,
	tag: RichTextFormat | 'span',
	presentation?: EditorialPresentation
): Range | null {
	if (
		tag === 'span' &&
		(!presentation ||
			!(presentation.property === 'class'
				? validEditorialClass(presentation.value)
				: ['color', 'background-color'].includes(presentation.property) &&
					validEditorialColor(presentation.value)))
	)
		return null;
	if (tag !== 'span' && presentation) return null;
	if (!rangeInside(root, range) || range.collapsed) return null;
	const parentOf = (node: Node) => (node instanceof Element ? node : node.parentElement);
	const start = parentOf(range.startContainer);
	const end = parentOf(range.endContainer);
	if (!start || !end || start.closest('a') || end.closest('a')) return null;
	const nearestBlock = (node: Element) => {
		let current: Element | null = node;
		while (current && current !== root) {
			if (blockTags.has(current.localName)) return current;
			current = current.parentElement;
		}
		return root;
	};
	if (nearestBlock(start) !== nearestBlock(end)) return null;
	const fragment = range.cloneContents();
	if (
		Array.from(fragment.querySelectorAll('*')).some(
			(el) => blockTags.has(el.localName) || el.localName === 'a'
		)
	)
		return null;
	// Lists and paragraphs are block-level. Do not nest them inside an existing paragraph.
	if (
		['p', 'ul', 'ol', 'h2', 'h3', 'h4', 'blockquote'].includes(tag) &&
		nearestBlock(start) !== root
	)
		return null;
	const doc = root.ownerDocument;
	const wrapper = doc.createElement(tag);
	if (tag === 'span' && presentation) {
		if (presentation.property === 'class') wrapper.setAttribute('class', presentation.value);
		else
			wrapper.setAttribute(
				'style',
				presentation.property + ': ' + presentation.value.toLowerCase()
			);
	}
	if (tag === 'ul' || tag === 'ol') {
		const li = doc.createElement('li');
		li.append(fragment);
		wrapper.append(li);
	} else wrapper.append(fragment);
	range.deleteContents();
	range.insertNode(wrapper);
	range.selectNodeContents(wrapper);
	return range;
}
