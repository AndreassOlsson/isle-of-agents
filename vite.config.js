import { defineConfig, loadEnv } from 'vite';
import island from './island.config.js';
import vercel from './vercel.json' with { type: 'json' };

// The page may talk to Linear and its own address, and to nobody else. Vercel sends these headers, and so does `npm run preview`.
const headers = Object.fromEntries(vercel.headers[0].headers.map((h) => [h.key, h.value]));

export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env },
    domain = env.SITE_URL || (env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${env.VERCEL_PROJECT_PRODUCTION_URL}` : '');
  return {
    build: { target: 'es2022', chunkSizeWarningLimit: 1200 },
    preview: { headers },
    plugins: [
      { name: 'site', transformIndexHtml: (html) => html.replaceAll('%SITE%', domain).replaceAll('%NAME%', island.name) },
    ], // link previews want a whole address
  };
});
