import { Readable } from 'node:stream';
import { Innertube, Platform, Log } from 'youtubei.js';

Log.setLevel(Log.Level.NONE);
// youtubei.js necesita evaluar el script del reproductor de YouTube para descifrar las URL
Platform.shim.eval = async (data) => new Function(data.output)();

const CLIENTS = ['MWEB', 'ANDROID_VR'];
let session;
const getSession = () =>
  (session ??= Innertube.create().catch((e) => { session = undefined; throw e; }));

// Solo se aceptan enlaces de YouTube; devuelve el ID del video o null
export function videoId(input) {
  try {
    const url = new URL(String(input).trim());
    const host = url.hostname.replace(/^(www|m|music)\./, '');
    let id = null;
    if (host === 'youtu.be') id = url.pathname.slice(1);
    else if (host === 'youtube.com') {
      id = url.searchParams.get('v') ?? url.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1];
    }
    return /^[\w-]{11}$/.test(id ?? '') ? id : null;
  } catch {
    return null;
  }
}

export async function getInfo(id) {
  const yt = await getSession();
  const info = await yt.getBasicInfo(id, { client: CLIENTS[0] });
  const { title, author, duration, thumbnail } = info.basic_info;
  if (!title) throw new Error(info.playability_status?.reason ?? 'Video no disponible');
  return { title, author, duration, thumbnail: thumbnail?.[0]?.url };
}

// Devuelve el video (MP4 con audio) como stream de Node, probando varios clientes
export async function openVideo(id) {
  const yt = await getSession();
  let lastError;
  for (const client of CLIENTS) {
    try {
      const info = await yt.getBasicInfo(id, { client });
      const web = await info.download({ type: 'video+audio', quality: 'best', format: 'mp4', client });
      const reader = web.getReader();
      // Se lee el primer bloque antes de responder, para detectar el bloqueo (403)
      const first = await reader.read();
      const stream = Readable.from((async function* () {
        try {
          for (let part = first; !part.done; part = await reader.read()) yield part.value;
        } finally {
          reader.cancel().catch(() => {});
        }
      })(), { objectMode: false });
      return { stream, title: info.basic_info.title ?? id };
    } catch (e) {
      lastError = e;
    }
  }
  throw lastError;
}

export function sendError(res, status, message) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify({ error: message }));
}
