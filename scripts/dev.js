// Solo para probar en tu PC (en Vercel se sirve la carpeta public)
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const files = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/worker.js': ['worker.js', 'text/javascript'],
  '/lame.min.js': ['lame.min.js', 'text/javascript'],
};

createServer(async (req, res) => {
  const file = files[req.url.split('?')[0]];
  if (!file) return res.writeHead(404).end();
  res.setHeader('Content-Type', file[1]);
  res.end(await readFile(new URL(`../public/${file[0]}`, import.meta.url)));
}).listen(3000, '127.0.0.1', () => console.log('http://localhost:3000'));
