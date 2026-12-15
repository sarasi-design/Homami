/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, loadEnv, type Plugin } from 'vite';

// The sitter landing (public/sitters) is plain HTML, not built by Vite. Its sign-up form needs the same two public
// Supabase settings as the app (address + publishable key, public by design: they ship inside the app too). This writes
// them to sitters/config.js from .env at build time (and serves it while developing), so they live in one place.
function sittersConfig(): Plugin {
  let js = '';
  return {
    name: 'sitters-config',
    configResolved(config) {
      const env = loadEnv(config.mode, process.cwd(), 'VITE_');
      js = `window.HOMAMI = ${JSON.stringify({ supabaseUrl: env.VITE_SUPABASE_URL || '', supabaseKey: env.VITE_SUPABASE_PUBLISHABLE_KEY || '' })};\n`;
    },
    configureServer(server) {
      server.middlewares.use('/sitters/config.js', (_req, res) => { res.setHeader('Content-Type', 'text/javascript'); res.end(js); });
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'sitters/config.js', source: js });
    },
  };
}

// The demo (/demo/, Sara Dec 15, 2026): same app, pretend backend inside the browser (src/demo). Built with
// `npm run build:demo` into dist/demo, with its own public files (demo-public: photos, service worker).
function demoPage(): Plugin {
  return {
    name: 'demo-page',
    transformIndexHtml: (html) =>
      html.replace('<title>', '<meta name="robots" content="noindex" />\n    <title>').replace(/<title>(.*?)<\/title>/, '<title>$1 demo</title>'),
  };
}

// https://vite.dev/config/
import path from 'node:path';
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { playwright } from '@vitest/browser-playwright';
const dirname = import.meta.dirname;

// More info at: https://storybook.js.org/docs/next/writing-tests/integrations/vitest-addon
export default defineConfig(({ mode }) => ({
  // Fixed at build time, so the real app's build leaves every demo-only line out
  define: { 'import.meta.env.VITE_DEMO': JSON.stringify(mode === 'demo' ? '1' : '0') },
  ...(mode === 'demo' ? { base: '/demo/', publicDir: 'demo-public' } : {}),
  plugins: mode === 'demo' ? [react(), tailwindcss(), demoPage()] : [react(), tailwindcss(), sittersConfig()],
  build: {
    ...(mode === 'demo' ? { outDir: 'dist/demo' } : {}),
    rolldownOptions: {
      output: {
        // React and Supabase in their own files: phones keep them between updates and only
        // download Homami's own code again after a deploy.
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/, priority: 2 },
            { name: 'supabase', test: /node_modules[\\/](@supabase|iceberg-js|tslib)[\\/]/, priority: 2 },
          ],
        },
      },
    },
  },
  test: {
    projects: [{
      // Unit tests: the app's own rules (money, dates, messages). Run with `npm test`.
      extends: true,
      test: {
        name: 'unit',
        environment: 'node',
        include: ['src/**/*.test.ts'],
      }
    }, {
      // Browser tests on a phone-sized screen, against the built app. Run with `npm run test:e2e`.
      extends: true,
      test: {
        name: 'e2e',
        environment: 'node',
        include: ['e2e/**/*.e2e.ts'],
        globalSetup: ['e2e/setup.ts'],
        testTimeout: 30000,
      }
    }, {
      extends: true,
      plugins: [
      // The plugin will run tests for the stories defined in your Storybook config
      // See options at: https://storybook.js.org/docs/next/writing-tests/integrations/vitest-addon#storybooktest
      storybookTest({
        configDir: path.join(dirname, '.storybook')
      })],
      test: {
        name: 'storybook',
        browser: {
          enabled: true,
          headless: true,
          provider: playwright({}),
          instances: [{
            browser: 'chromium'
          }]
        }
      }
    }]
  }
}));
