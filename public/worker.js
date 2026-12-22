// Codifica a MP3 fuera del hilo principal para que la página no se congele
importScripts('lame.min.js');

const toInt16 = (samples) => {
  const out = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    out[i] = Math.max(-1, Math.min(1, samples[i])) * 32767;
  }
  return out;
};

onmessage = ({ data: { channels, sampleRate, kbps } }) => {
  const encoder = new lamejs.Mp3Encoder(channels.length, sampleRate, kbps);
  const [left, right] = channels.map(toInt16);
  const chunks = [];
  const BLOCK = 1152;
  for (let i = 0; i < left.length; i += BLOCK) {
    const chunk = encoder.encodeBuffer(left.subarray(i, i + BLOCK), right?.subarray(i, i + BLOCK));
    if (chunk.length) chunks.push(chunk);
    if (i % (BLOCK * 200) === 0) postMessage({ progress: i / left.length });
  }
  const end = encoder.flush();
  if (end.length) chunks.push(end);
  postMessage({ blob: new Blob(chunks, { type: 'audio/mpeg' }) });
};
