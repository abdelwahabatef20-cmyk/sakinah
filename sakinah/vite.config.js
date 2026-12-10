import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

import {
  GATED_DIRECTORIES,
  TRANSLATION_FLAG,
  isPublished,
  stripTranslation,
  withheldDirectories,
} from './scripts/publication-gate.mjs';
import { buildSearchIndex } from './scripts/search-index.mjs';

const src = new URL('./src', import.meta.url).pathname;
const root = new URL('.', import.meta.url).pathname;

/**
 * The same publication gate `npm run build` applies, applied to the dev server,
 * so `npm run dev` shows what a visitor would get rather than the raw dataset
 * sitting in public/. The build is still the thing that matters; this keeps the
 * two from disagreeing while someone is working on the UI.
 */
function publicationGate(env) {
  const withheld = GATED_DIRECTORIES.filter((gate) => !isPublished(env, gate.flag)).map(
    (gate) => `/${gate.dir}/`,
  );
  const translationOn = isPublished(env, TRANSLATION_FLAG);
  const translatedFile = /^\/data\/quran\/(surahs\/\d{3}\.json|verses\.json)$/;

  return {
    name: 'sakinah-publication-gate',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = (req.url ?? '').split('?')[0];

        if (withheld.some((prefix) => url.startsWith(prefix))) {
          res.statusCode = 404;
          res.setHeader('content-type', 'text/plain; charset=utf-8');
          res.end('Not published');
          return;
        }

        if (!translationOn && translatedFile.test(url)) {
          const file = path.join(root, 'public', url);
          readFile(file, 'utf8')
            .then((text) => {
              const data = JSON.parse(text);
              stripTranslation(data);
              res.setHeader('content-type', 'application/json; charset=utf-8');
              res.end(JSON.stringify(data));
            })
            .catch(next);
          return;
        }

        next();
      });
    },
  };
}

/**
 * The search index, served in dev the way `npm run build` writes it.
 *
 * It is built once from public/data under the same gate and kept for the life
 * of the dev server: the datasets do not change while the server runs, and a
 * rebuild on every request would make each search feel broken. Restart the
 * server after changing a dataset.
 */
function searchIndex(env) {
  let built = null;

  return {
    name: 'sakinah-search-index',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = (req.url ?? '').split('?')[0];
        if (!url.startsWith('/data/search/')) {
          next();
          return;
        }

        if (!built) {
          built = buildSearchIndex({ root: path.join(root, 'public'), withheld: withheldDirectories(env) }).catch(
            (error) => {
              built = null;
              throw error;
            },
          );
        }

        built
          .then(({ manifest, shards }) => {
            const name = url.slice('/data/search/'.length);
            const body = name === 'manifest.json' ? manifest : shards[name.replace(/\.json$/, '')];
            if (!body) {
              res.statusCode = 404;
              res.setHeader('content-type', 'text/plain; charset=utf-8');
              res.end('Not found');
              return;
            }
            res.setHeader('content-type', 'application/json; charset=utf-8');
            res.end(body);
          })
          .catch(next);
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [react(), tailwindcss(), publicationGate(env), searchIndex(env)],
    resolve: {
      alias: { '@': src },
    },
    server: {
      host: '127.0.0.1',
      port: 5173,
    },
  };
});
