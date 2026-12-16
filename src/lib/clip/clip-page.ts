/**
 * The page that runs inside the hidden WebView. It loads Transformers.js from a CDN, downloads
 * the vision half of the recognition model once (cached by the WebView afterwards), and turns
 * photos into embeddings for React Native.
 *
 * Only the vision half runs on the phone. What a photo is compared against, one text embedding
 * per machine, is computed ahead of time by scripts/build-scan-classes.mjs and ships with the app.
 *
 * Protocol (JSON strings over postMessage):
 *   RN -> page: { id, op: 'images', images: string[] }   // data URLs
 *               { id, op: 'ping' }
 *   page -> RN: { type: 'status', stage }                 // 'loading' | 'ready'
 *               { type: 'progress', file, pct }
 *               { type: 'partial', id, index, total }
 *               { type: 'ok', id, embeddings: number[][] }
 *               { type: 'error', id?, message }
 */
import { SCAN_MODEL } from '@/data/generated-scan-classes';

export const TRANSFORMERS_CDN = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1';

export const CLIP_PAGE_HTML = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>html,body{background:#0B0D10;color:#9AA3AF;font:12px system-ui;margin:0}</style>
</head>
<body>
<div id="log"></div>
<script>
  const post = (m) => { try { window.ReactNativeWebView.postMessage(JSON.stringify(m)); } catch (e) {} };
  window.onerror = (msg, src, line) => post({ type: 'error', message: String(msg) + ' @' + line });
  window.addEventListener('unhandledrejection', (e) => post({ type: 'error', message: 'unhandled: ' + (e.reason && e.reason.message ? e.reason.message : String(e.reason)) }));
</script>
<script type="module">
  import { env, AutoProcessor, SiglipVisionModel, RawImage } from '${TRANSFORMERS_CDN}';

  const MODEL = '${SCAN_MODEL}';
  env.allowLocalModels = false;
  env.useBrowserCache = true;
  if (env.backends && env.backends.onnx && env.backends.onnx.wasm) {
    env.backends.onnx.wasm.numThreads = 1;
    env.backends.onnx.wasm.proxy = false;
  }

  let processor, visionModel;
  const lastPct = {};
  const progress = (p) => {
    if (p && p.status === 'progress' && p.file) {
      const pct = Math.round(p.progress || 0);
      if (lastPct[p.file] !== pct) { lastPct[p.file] = pct; post({ type: 'progress', file: p.file, pct }); }
    }
  };

  async function load() {
    post({ type: 'status', stage: 'loading' });
    const opts = { progress_callback: progress };
    processor = await AutoProcessor.from_pretrained(MODEL, opts);
    visionModel = await SiglipVisionModel.from_pretrained(MODEL, { ...opts, dtype: 'q8' });
    post({ type: 'status', stage: 'ready' });
  }

  function normalizeRows(tensor) {
    const rows = tensor.tolist();
    return rows.map((r) => {
      let s = 0; for (const v of r) s += v * v;
      const n = Math.sqrt(s) || 1;
      return r.map((v) => +(v / n).toFixed(6));
    });
  }

  async function embedImage(dataUrl) {
    const img = await RawImage.read(dataUrl);
    const inputs = await processor(img);
    const { pooler_output } = await visionModel(inputs);
    return normalizeRows(pooler_output)[0];
  }

  const ready = load().catch((e) => { post({ type: 'error', message: 'load failed: ' + (e && e.message ? e.message : String(e)) }); throw e; });

  async function handle(raw) {
    let msg;
    try { msg = JSON.parse(raw); } catch (e) { return; }
    if (!msg || !msg.op) return;
    try {
      await ready;
      if (msg.op === 'images') {
        const out = [];
        for (let i = 0; i < msg.images.length; i++) {
          out.push(await embedImage(msg.images[i]));
          post({ type: 'partial', id: msg.id, index: i + 1, total: msg.images.length });
        }
        post({ type: 'ok', id: msg.id, embeddings: out });
      } else if (msg.op === 'ping') {
        post({ type: 'ok', id: msg.id, embeddings: [] });
      }
    } catch (e) {
      post({ type: 'error', id: msg.id, message: e && e.message ? e.message : String(e) });
    }
  }

  window.addEventListener('message', (e) => handle(e.data));
  document.addEventListener('message', (e) => handle(e.data));
</script>
</body>
</html>`;
