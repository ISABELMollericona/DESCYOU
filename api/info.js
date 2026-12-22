import { videoId, getInfo, sendError } from '../lib/youtube.js';

export default async function handler(req, res) {
  const id = videoId(new URL(req.url, 'http://x').searchParams.get('url'));
  if (!id) return sendError(res, 400, 'Pega un enlace válido de YouTube.');
  try {
    const data = await getInfo(id);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify(data));
  } catch (e) {
    console.error(e.message);
    sendError(res, 502, 'YouTube no entregó el video. Puede ser privado o estar bloqueando al servidor.');
  }
}
