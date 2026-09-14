import { createRequire } from 'node:module';
import { cp, mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const require = createRequire(import.meta.url);
// Resolve through react-pdf so its API and the copied worker always use the same version.
const reactPdfRequire = createRequire(require.resolve('react-pdf'));
const source = path.dirname(reactPdfRequire.resolve('pdfjs-dist/package.json'));
const { version } = JSON.parse(await readFile(path.join(source, 'package.json'), 'utf8'));
const target = path.resolve('public/pdfjs', version);
await mkdir(target, { recursive: true });
await cp(path.join(source, 'build/pdf.worker.min.mjs'), path.join(target, 'pdf.worker.min.mjs'));
for (const directory of ['cmaps', 'standard_fonts', 'wasm']) {
  await cp(path.join(source, directory), path.join(target, directory), { recursive: true });
}
console.log(`PDF.js ${version}: worker, fontes e decodificadores preparados.`);
