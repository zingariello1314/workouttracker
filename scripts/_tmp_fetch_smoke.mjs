import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const token = fs
  .readFileSync(path.join(process.env.LOCALAPPDATA, 'MomentumAssistant', 'token'), 'utf8')
  .trim();

const created = await fetch('http://127.0.0.1:8791/v1/conversations', {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
  body: '{}',
});
const createdText = await created.text();
console.log('create', created.status, createdText.slice(0, 180));
const cid = JSON.parse(createdText)?.result?.id;
if (!cid) process.exit(2);

const streamed = await fetch(`http://127.0.0.1:8791/v1/conversations/${cid}/messages`, {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
    Accept: 'text/event-stream',
  },
  body: JSON.stringify({
    text: 'Reponds seulement avec le mot PING-OK.',
    requestId: crypto.randomUUID().replace(/-/g, ''),
  }),
});
console.log('stream status', streamed.status);
const body = await streamed.text();
console.log(body.slice(0, 1500));
console.log('---tail---');
console.log(body.slice(-500));

const prov = await fetch('http://127.0.0.1:8791/v1/provider', {
  headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
});
const pj = await prov.json();
console.log('activeGeneration', pj?.result?.activeGeneration);
