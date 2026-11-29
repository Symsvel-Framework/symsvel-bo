import { defineConfig } from '@playwright/test';

export default defineConfig({
	webServer: { command: 'npm run build && npm run preview', port: 4173 },
	use: { locale: 'fr-FR' },
	testMatch: '**/*.e2e.{ts,js}'
});
