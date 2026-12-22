import { spawn } from 'node:child_process';
import { pipeline } from 'node:stream';
import ffmpegPath from 'ffmpeg-static';
import { videoId, openVideo, sendError } from '../lib/youtube.js';

export default async function handler(req, res) {
  const params = new URL(req.url, 'http://x').searchParams;
  const id = videoId(params.get('url'));
  const format = params.get('format') === 'mp3' ? 'mp3' : 'mp4';
  if (!id) return sendError(res, 400, 'Pega un enlace válido de YouTube.');

  let video;
  try {
    video = await openVideo(id);
  } catch (e) {
    console.error(e.message);
    return sendError(res, 502, 'YouTube bloqueó la descarga o el video no está disponible.');
  }

  const name = `${video.title.replace(/[\\/:*?"<>|\r\n]+/g, ' ').trim().slice(0, 100) || id}.${format}`;
  res.setHeader('Content-Type', format === 'mp3' ? 'audio/mpeg' : 'video/mp4');
  res.setHeader('Content-Disposition',
    `attachment; filename="${id}.${format}"; filename*=UTF-8''${encodeURIComponent(name.toWellFormed())}`);

  // Si algo falla a mitad, se corta la conexión para que el navegador no dé el archivo por completo
  const fail = (e) => { if (e) { console.error(e.message); res.destroy(); } };

  if (format === 'mp4') return pipeline(video.stream, res, fail);

  const ffmpeg = spawn(ffmpegPath,
    ['-loglevel', 'error', '-i', 'pipe:0', '-vn', '-b:a', '128k', '-f', 'mp3', 'pipe:1'],
    { stdio: ['pipe', 'pipe', 'inherit'] });
  ffmpeg.on('error', fail);
  ffmpeg.on('close', (code) => (code === 0 ? res.end() : res.destroy()));
  ffmpeg.stdout.pipe(res, { end: false });
  pipeline(video.stream, ffmpeg.stdin, (e) => { if (e && e.code !== 'EPIPE') { ffmpeg.kill(); fail(e); } });
  res.on('close', () => ffmpeg.kill());
}
