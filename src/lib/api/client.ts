import { localizedApiPath, type ApiLocaleOptions } from './locales';
import { observeMaintenance } from './maintenance';
import { binaryError, readBinaryResponse, type BinaryResponseOptions } from './binary';

export class ApiError extends Error {
	constructor(
		message: string,
		public readonly status: number,
		public readonly code?: string
	) {
		super(message);
		this.name = 'ApiError';
	}
}

export type ApiRequestInit = RequestInit &
	ApiLocaleOptions & {
		/** Public requests never receive credentials or Authorization headers. */
		public?: boolean;
		/** Optional access token supplied by the Auth integration. */
		accessToken?: string;
		/** Explicit bounded binary response; JSON remains the default. */
		binary?: BinaryResponseOptions;
	};

export function apiBaseUrl(): string {
	const configured = import.meta.env.PUBLIC_API_URL?.trim();
	if (configured) return configured.replace(/\/$/, '');
	if (typeof window === 'undefined') {
		throw new Error('PUBLIC_API_URL is required outside the browser.');
	}
	const { protocol, hostname, port } = window.location;
	const backendHostname = hostname.startsWith('bo.') ? `backend.${hostname.slice(3)}` : hostname;
	return `${protocol}//${backendHostname}${port ? `:${port}` : ''}`;
}

export async function api<T>(path: string, init: ApiRequestInit = {}): Promise<T> {
	const {
		public: isPublic = false,
		accessToken,
		skipLocales,
		uiLang,
		translationLang,
		binary,
		...requestInit
	} = init;
	if (!path.startsWith('/') || path.startsWith('//') || /[\\\r\n]/.test(path)) {
		throw new Error('API paths must be root-relative.');
	}
	if (binary && (
		!Number.isSafeInteger(binary.maxBytes) || binary.maxBytes < 1 ||
		!/^[a-z0-9][a-z0-9!#	const headers = new Headers(requestInit.headers);
	headers.set('Accept', 'application/json');^_.+-]*\/[a-z0-9][a-z0-9!#	const headers = new Headers(requestInit.headers);
	headers.set('Accept', 'application/json');^_.+-]*$/.test(binary.mimeType) ||
		isPublic || !accessToken || requestInit.body ||
		(requestInit.method && requestInit.method.toUpperCase() !== 'GET')
	)) {
		throw binaryError('invalidOptions', 400, uiLang);
	}
	const headers = new Headers(requestInit.headers);
	headers.set('Accept', binary?.mimeType ?? 'application/json');
	if (requestInit.body && !headers.has('Content-Type') && !(requestInit.body instanceof FormData)) {
		headers.set('Content-Type', 'application/json');
	}
	if (isPublic) {
		headers.delete('Authorization');
		headers.delete('Cookie');
		headers.delete('Proxy-Authorization');
	} else if (accessToken) {
		headers.set('Authorization', `Bearer ${accessToken}`);
	}
	const response = await fetch(
		`${apiBaseUrl()}${localizedApiPath(path, { skipLocales, uiLang, translationLang })}`,
		{
			...requestInit,
			...(binary ? { redirect: 'error' as const, cache: 'no-store' as const } : {}),
			credentials: isPublic ? 'omit' : requestInit.credentials,
			headers
		}
	);
	if (binary) {
		observeMaintenance(response);
		if (response.ok) {
			return (await readBinaryResponse(response, binary, uiLang, requestInit.signal)) as T;
		}
		// Preserve the normal JSON error contract, but bound even error bodies.
		let payload: { error?: { message?: unknown; code?: unknown } } = {};
		try {
			const errorBody = await readBinaryResponse(
				response, { maxBytes: 65536, mimeType: 'application/json' }, uiLang, requestInit.signal, true
			);
			payload = JSON.parse(await errorBody.text()) ?? {};
		} catch {
			requestInit.signal?.throwIfAborted();
		}
		observeMaintenance(response, payload);
		throw new ApiError(
			typeof payload?.error?.message === 'string' ? payload.error.message : 'API request failed.',
			response.status,
			typeof payload?.error?.code === 'string' ? payload.error.code : undefined
		);
	}
	if (response.ok && response.status === 204) {
		observeMaintenance(response);
		return undefined as T;
	}
	const payload = await response.json().catch(() => ({}));
	observeMaintenance(response, payload);
	if (!response.ok) {
		const error = payload?.error;
		throw new ApiError(
			typeof error?.message === 'string' ? error.message : 'API request failed.',
			response.status,
			typeof error?.code === 'string' ? error.code : undefined
		);
	}
	return payload as T;
}
