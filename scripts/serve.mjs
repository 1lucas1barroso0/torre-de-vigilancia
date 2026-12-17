import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { publicRoutes } from '../app/site.mjs';
import { masterManualJavaScript, masterManualModule, masterManualName, masterManualSource } from './compile-manual.mjs';

const root = new URL('../', import.meta.url);
const routes = new Set(publicRoutes);
const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.webp': 'image/webp',
  '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json',
  '.md': 'text/markdown; charset=utf-8',
};
const configuredPort = process.env.DC_PREVIEW_PORT ?? process.env.PORT ?? '4173';
const server = createServer(async (req, res) => {
  const pathname = new URL(req.url ?? '/', 'http://localhost').pathname.replace(/\/$/, '') || '/';
  const path = routes.has(pathname) && pathname !== '/ben10.html' ? '/index.html' : pathname;
  if (path !== '/index.html' && path !== '/ben10.html' && !/^\/(app|assets)\/[\w./-]+$/.test(path)) {
    res.writeHead(404).end('Página não encontrada.');
    return;
  }
  try {
    const source = ['/assets/pdfmake.min.js','/assets/vfs_fonts.js'].includes(path) ? new URL('node_modules/pdfmake/build/'+path.slice(8),root) : path === '/assets/' + masterManualName ? masterManualSource : new URL('.' + path, root);
    const data = path === masterManualModule ? await masterManualJavaScript() : await readFile(source);
    res.writeHead(200, { 'Content-Type': types[extname(path)] ?? 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404).end('Arquivo não encontrado.');
  }
});
server.listen(+configuredPort, '0.0.0.0', () => {
  console.log('Torre de Vigilância em http://localhost:' + configuredPort);
});
