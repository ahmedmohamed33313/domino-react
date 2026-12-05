import { defineConfig, mergeConfig } from 'vite';
import base from './vite.config.js';
// Deploy build: same app, but every asset lands at the site root so the
// published folder can be uploaded flat (GitHub web upload has no folders).
export default defineConfig((env) => mergeConfig(base, { build: { assetsDir: '', outDir: 'dist-flat' } }));
