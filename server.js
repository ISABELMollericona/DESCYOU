// Solo para probar en tu PC (en Vercel no se usa)
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import info from './api/info.js';
import download from './api/download.js';

createServer(async (req, res) => {
  if (req.url.startsWith('/api/info')) return info(req, res);
  if (req.url.startsWith('/api/download')) return download(req, res);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.end(await readFile(new URL('./public/index.html', import.meta.url)));
}).listen(3000, '127.0.0.1', () => console.log('http://localhost:3000'));
