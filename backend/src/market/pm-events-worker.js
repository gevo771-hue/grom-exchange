/**
 * Parse thread for Gamma `/events` pages (07.12). A chunk of 20 top events is ~5 MB of JSON; parsing it on the
 * server's only thread held every request for ~0.4 s. Here it is parsed off the main thread, trimmed to the fields
 * the catalog reads, and sent back as a ~4× smaller JSON string. See pm-events-parse.js.
 */
import { parentPort } from 'node:worker_threads';
import { slimPmEvents } from './pm-events-slim.js';

const decoder = new TextDecoder('utf-8');

parentPort.on('message', (msg) => {
  const id = msg?.id;
  try {
    let data = null;
    try {
      data = JSON.parse(decoder.decode(msg.buf));
    } catch (_) {
      data = null; // invalid JSON → [] (as before: axios handed back a string, not an array)
    }
    parentPort.postMessage({ id, json: JSON.stringify(slimPmEvents(data)) });
  } catch (e) {
    parentPort.postMessage({ id, error: String(e?.message || e) });
  }
});
