import { get } from 'svelte/store';
import { generatedTranslation } from '../i18n/generated-translations';
import { uiLanguage } from './locales';
import { ApiError } from './client';

export type BinaryResponseOptions = { maxBytes: number; mimeType: string };
type BinaryErrorKey = 'invalidOptions' | 'tooLarge' | 'invalidResponse';

export function binaryError(key: BinaryErrorKey, status: number, language?: string): ApiError {
	const code = 'binary_' + key;
	const locale =
		language ?? get(uiLanguage) ?? (typeof navigator !== 'undefined' ? navigator.language : 'en');
	return new ApiError(
		generatedTranslation(locale, 'bo.system.apiBinary.' + key) ?? code,
		status,
		code
	);
}

/** Bound actual decoded bytes, not just Content-Length, before constructing a Blob. */
export async function readBinaryResponse(
	response: Response,
	options: BinaryResponseOptions,
	language?: string,
	signal?: AbortSignal | null,
	errorBody = false
): Promise<Blob> {
	const type = response.headers.get('Content-Type')?.split(';', 1)[0].trim().toLowerCase();
	const declared = response.headers.get('Content-Length');
	const cancel = async () => {
		await response.body?.cancel().catch(() => undefined);
	};
	if ((!errorBody && response.status !== 200) || type !== options.mimeType || !response.body) {
		await cancel();
		throw binaryError('invalidResponse', 502, language);
	}
	if (declared !== null && (!/^\d+$/.test(declared) || Number(declared) > options.maxBytes)) {
		await cancel();
		throw binaryError('tooLarge', 413, language);
	}
	const reader = response.body.getReader();
	const chunks: Uint8Array<ArrayBuffer>[] = [];
	let size = 0;
	try {
		signal?.throwIfAborted();
		while (true) {
			const { value, done } = await reader.read();
			signal?.throwIfAborted();
			if (done) break;
			if (value.byteLength > options.maxBytes - size) {
				throw binaryError('tooLarge', 413, language);
			}
			size += value.byteLength;
			chunks.push(new Uint8Array(value));
		}
		// Content-Length can describe compressed bytes; don't compare in that case.
		if (
			declared !== null &&
			!response.headers.get('Content-Encoding') &&
			size !== Number(declared)
		) {
			throw binaryError('invalidResponse', 502, language);
		}
		return new Blob(chunks, { type });
	} catch (error) {
		await reader.cancel().catch(() => undefined);
		throw error;
	} finally {
		reader.releaseLock();
	}
}
