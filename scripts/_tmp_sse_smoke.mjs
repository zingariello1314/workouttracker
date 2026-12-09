import fs from 'fs';
import http from 'http';
import crypto from 'crypto';
import path from 'path';
import os from 'os';

const maHome = path.join(process.env.LOCALAPPDATA, 'MomentumAssistant');
const token = fs.readFileSync(path.join(maHome, 'token'), 'utf8').trim();

function req(method, p, { body, accept } = {}) {
  return new Promise((resolve, reject) => {
    const payload = body != null ? Buffer.from(body, 'utf8') : null;
    const headers = {
      Authorization: `Bearer ${token}`,
      Accept: accept || 'application/json',
      Connection: 'close',
    };
    if (payload) {
      headers['Content-Type'] = 'application/json';
      headers['Content-Length'] = String(payload.length);
    }
    const r = http.request(
      { hostname: '127.0.0.1', port: 8791, path: p, method, headers },
      (res) => {
        const chunks = [];
        res.on('data', (d) => chunks.push(d));
        res.on('end', () =>
          resolve({ status: res.statusCode, body: Buffer.concat(chunks).toString('utf8') }),
        );
      },
    );
    r.on('error', reject);
    if (payload) r.write(payload);
    r.end();
  });
}

const created = await req('POST', '/v1/conversations', { body: '{}' });
console.log('create', created.status, created.body.slice(0, 200));
const cid = JSON.parse(created.body)?.result?.id;
if (!cid) process.exit(2);

const msgBody = JSON.stringify({
  text: 'Reponds seulement avec le mot PING-OK.',
  requestId: crypto.randomUUID().replace(/-/g, ''),
});
const streamed = await req('POST', `/v1/conversations/${cid}/messages`, {
  body: msgBody,
  accept: 'text/event-stream',
});
console.log('stream', streamed.status);
console.log(streamed.body.slice(0, 1200));
console.log('---tail---');
console.log(streamed.body.slice(-400));

const prov = await req('GET', '/v1/provider', {});
const active = JSON.parse(prov.body)?.result?.activeGeneration;
console.log('activeGeneration', active);
