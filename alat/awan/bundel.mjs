// node awan/bundel.mjs <folder situs> <nomor versi game> [uji]   membuat situs/awan/*.js. Perlu: npm i esbuild firebase
import { buildSync } from 'esbuild'; import { rmSync } from 'fs'; import { dirname, join } from 'path'; import { fileURLToPath } from 'url';
const [, , S, v, uji] = process.argv, D = dirname(fileURLToPath(import.meta.url)); rmSync(join(S, 'awan'), { recursive: true, force: true });
buildSync({ entryPoints: ['game', 'depan', 'admin'].map(n => join(D, n + '.js')), outdir: join(S, 'awan'), bundle: true, splitting: true, format: 'esm', minify: true, target: 'es2020', charset: 'utf8', legalComments: 'none', chunkNames: 'bagian-[hash]', define: { UJI_LOKAL: uji ? 'true' : 'false', VERSI_GAME: String(+v) }, nodePaths: [join(D, '..', 'node_modules')] });
