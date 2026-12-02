import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api, ApiError } from './client';
import { get } from 'svelte/store';
import { maintenanceState } from './maintenance';

describe('BO API client security', () => {
	beforeEach(() => {
		vi.stubEnv('PUBLIC_API_URL', 'https://backend.example.test');
		vi.stubGlobal('fetch', vi.fn());
	});

	afterEach(() => {
		vi.unstubAllGlobals();
		vi.unstubAllEnvs();
	});

	it('strips credentials and Authorization from public requests', async () => {
		const mockedFetch = vi.mocked(fetch);
		mockedFetch.mockResolvedValueOnce(
			new Response(JSON.stringify({ ok: true }), {
				status: 200,
				headers: { 'Content-Type': 'application/json' }
			})
		);
		await api('/apibo/auth/login', {
			method: 'POST',
			public: true,
			credentials: 'include',
			headers: {
				Authorization: 'Bearer leaked',
				Cookie: 'session=leaked',
				'Proxy-Authorization': 'Basic leaked'
			},
			body: JSON.stringify({ email: 'admin@example.test', password: 'secret' })
		});
		const [url, init] = mockedFetch.mock.calls[0];
		expect(String(url)).toContain('/apibo/auth/login?');
		expect(init?.credentials).toBe('omit');
		expect(new Headers(init?.headers).has('Authorization')).toBe(false);
		expect(new Headers(init?.headers).has('Cookie')).toBe(false);
		expect(new Headers(init?.headers).has('Proxy-Authorization')).toBe(false);
	});

	it('sends a supplied access token only on authenticated requests', async () => {
		const mockedFetch = vi.mocked(fetch);
		mockedFetch.mockResolvedValueOnce(new Response(null, { status: 204 }));
		await api('/apibo/auth/me', { accessToken: 'example-token' });
		const [, init] = mockedFetch.mock.calls[0];
		expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer example-token');
	});

	it('rejects protocol-relative URLs without fetching', async () => {
		await expect(api('//other.example.test/path')).rejects.toThrow('root-relative');
		expect(fetch).not.toHaveBeenCalled();
	});

	it('rejects backslash and newline path escapes', async () => {
		await expect(api('/\\\\other.example.test')).rejects.toThrow('root-relative');
		await expect(api('/apibo/auth/me' + String.fromCharCode(10) + 'Injected: yes')).rejects.toThrow(
			'root-relative'
		);
		expect(fetch).not.toHaveBeenCalled();
	});

	it('does not treat an unsuccessful empty response as success', async () => {
		vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 401 }));
		await expect(api('/apibo/auth/me')).rejects.toMatchObject({
			status: 401,
			message: 'API request failed.'
		});
	});

	it('uses a safe fallback for malformed backend error payloads', async () => {
		vi.mocked(fetch).mockResolvedValueOnce(
			new Response(JSON.stringify({ error: { message: 42, code: 17 } }), { status: 500 })
		);
		await expect(api('/apibo/auth/me')).rejects.toMatchObject({
			status: 500,
			message: 'API request failed.',
			code: undefined
		});
	});

	it('preserves the backend error code and status', async () => {
		vi.mocked(fetch).mockResolvedValueOnce(
			new Response(
				JSON.stringify({ error: { code: 'invalid_session', message: 'Session expired.' } }),
				{ status: 401, headers: { 'Content-Type': 'application/json' } }
			)
		);
		await expect(api('/apibo/auth/me')).rejects.toMatchObject({
			name: 'ApiError',
			status: 401,
			code: 'invalid_session'
		} satisfies Partial<ApiError>);
	});
});

describe('Bounded authenticated binary responses', () => {
	beforeEach(() => {
		vi.stubEnv('PUBLIC_API_URL', 'https://backend.example.test');
		vi.stubGlobal('fetch', vi.fn());
		maintenanceState.set('unknown');
	});
	afterEach(() => {
		vi.unstubAllGlobals();
		vi.unstubAllEnvs();
		maintenanceState.set('unknown');
	});
	const init = {
		accessToken: 'example-token',
		credentials: 'omit' as const,
		binary: { maxBytes: 4, mimeType: 'application/pdf' }
	};

	it('preserves binary bytes, authorization, locale and maintenance observation', async () => {
		vi.mocked(fetch).mockResolvedValueOnce(
			new Response(new Uint8Array([0, 1, 2, 255]), {
				headers: {
					'Content-Type': 'application/pdf',
					'Content-Length': '4',
					'X-SymSvel-Maintenance': 'false'
				}
			})
		);
		const blob = await api<Blob>('/apibo/example/document', { ...init, uiLang: 'fr' });
		expect(blob.type).toBe('application/pdf');
		expect(new Uint8Array(await blob.arrayBuffer())).toEqual(new Uint8Array([0, 1, 2, 255]));
		const [url, options] = vi.mocked(fetch).mock.calls[0];
		expect(String(url)).toContain('ui_lang=fr');
		expect(options).toMatchObject({ credentials: 'omit', redirect: 'error', cache: 'no-store' });
		expect(new Headers(options?.headers).get('Authorization')).toBe('Bearer example-token');
		expect(new Headers(options?.headers).get('Accept')).toBe('application/pdf');
		expect(get(maintenanceState)).toBe('open');
	});

	it('rejects oversized streamed bytes even without Content-Length and cancels the reader', async () => {
		const cancel = vi.fn();
		let count = 0;
		const body = new ReadableStream<Uint8Array>({
			pull(controller) {
				count++;
				controller.enqueue(new Uint8Array([1, 2, 3]));
			},
			cancel
		});
		vi.mocked(fetch).mockResolvedValueOnce(
			new Response(body, { headers: { 'Content-Type': 'application/pdf' } })
		);
		await expect(api('/apibo/example/document', { ...init, uiLang: 'fr' })).rejects.toMatchObject({
			code: 'binary_tooLarge',
			status: 413,
			message: 'La réponse dépasse la taille maximale autorisée.'
		});
		expect(cancel).toHaveBeenCalledOnce();
		expect(count).toBeLessThan(5);
	});

	it('rejects unexpected content and incomplete HTTP success without exposing the response', async () => {
		vi.mocked(fetch).mockResolvedValueOnce(
			new Response('<html>', { headers: { 'Content-Type': 'text/html' } })
		);
		await expect(api('/apibo/example/document', { ...init, uiLang: 'de' })).rejects.toMatchObject({
			code: 'binary_invalidResponse',
			message: 'Invalid binary response.'
		});
		vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 204 }));
		await expect(api('/apibo/example/document', init)).rejects.toMatchObject({
			code: 'binary_invalidResponse'
		});
	});

	it('preserves JSON authorization errors and observes maintenance on errors', async () => {
		vi.mocked(fetch).mockResolvedValueOnce(
			new Response(JSON.stringify({ error: { code: 'unauthorized', message: 'Denied' } }), {
				status: 401,
				headers: {
					'Content-Type': 'application/json',
					'X-SymSvel-Maintenance': 'true',
					'X-SymSvel-Maintenance-Mode': 'technical'
				}
			})
		);
		await expect(api('/apibo/example/document', init)).rejects.toMatchObject({
			status: 401,
			code: 'unauthorized'
		});
		expect(get(maintenanceState)).toBe('technical');
	});

	it('rejects invalid limits or public requests before contacting the backend', async () => {
		await expect(
			api('/apibo/example/document', { ...init, binary: { ...init.binary, maxBytes: 0 } })
		).rejects.toMatchObject({ code: 'binary_invalidOptions' });
		await expect(api('/apibo/example/document', { ...init, public: true })).rejects.toMatchObject({
			code: 'binary_invalidOptions'
		});
		expect(fetch).not.toHaveBeenCalled();
	});
});

describe('Binary MIME syntax', () => {
	it('accepts structured MIME suffixes and rejects wildcards before fetching', async () => {
		vi.stubEnv('PUBLIC_API_URL', 'https://backend.example.test');
		vi.stubGlobal('fetch', vi.fn());
		try {
			const mimeType = 'application/vnd.example+json';
			vi.mocked(fetch).mockResolvedValueOnce(
				new Response('data', {
					headers: { 'Content-Type': mimeType }
				})
			);
			const result = await api<Blob>('/apibo/example/document', {
				accessToken: 'example-token',
				binary: { maxBytes: 16, mimeType }
			});
			expect(result.type).toBe(mimeType);
			await expect(
				api('/apibo/example/document', {
					accessToken: 'example-token',
					binary: { maxBytes: 16, mimeType: 'application/*' }
				})
			).rejects.toMatchObject({ code: 'binary_invalidOptions' });
			expect(fetch).toHaveBeenCalledOnce();
		} finally {
			vi.unstubAllGlobals();
			vi.unstubAllEnvs();
		}
	});
});
