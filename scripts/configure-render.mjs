import { readFile, writeFile } from 'node:fs/promises';

const value = process.env.DOG_API_ORIGIN;
if (!value) {
  throw new Error('Set DOG_API_ORIGIN to the HTTPS origin of your Render API.');
}

const apiUrl = new URL(value);
if (apiUrl.protocol !== 'https:' || ![apiUrl.origin, apiUrl.origin + '/'].includes(value)) {
  throw new Error('DOG_API_ORIGIN must be an HTTPS origin without a path, query, or credentials.');
}

const indexFile = new URL('../dist/dog-web-client/browser/index.html', import.meta.url);
const html = await readFile(indexFile, 'utf8');
const placeholder = '<meta name="dog-api-origin" content="">';
if (!html.includes(placeholder)) {
  throw new Error('The built index.html is missing the dog-api-origin placeholder.');
}
await writeFile(indexFile, html.replace(placeholder, `<meta name="dog-api-origin" content="${apiUrl.origin}">`));
