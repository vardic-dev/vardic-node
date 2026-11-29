// Receive Vardic webhooks and check their signature.
// Run: VARDIC_WEBHOOK_SECRET=whsec_... node examples/webhook-server.mjs
// Then register the public URL of this server: vardic.monitoring.create({ registration, url }).
import { createServer } from 'node:http';
import { verifyWebhook } from '../index.js';

const secret = process.env.VARDIC_WEBHOOK_SECRET;
if (!secret) throw new Error('Set VARDIC_WEBHOOK_SECRET');

createServer(async (req, res) => {
  if (req.method !== 'POST') { res.writeHead(405).end(); return; }
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const rawBody = Buffer.concat(chunks).toString('utf8'); // verify the exact bytes, not re-serialised JSON

  if (!(await verifyWebhook(rawBody, req.headers['vardic-signature'], secret))) {
    res.writeHead(400).end('bad signature');
    return;
  }
  const event = JSON.parse(rawBody);
  console.log('Received', event.type, JSON.stringify(event.data));
  res.writeHead(200).end('ok'); // answer any 2xx within 8 seconds
}).listen(Number(process.env.PORT ?? 3000), () => console.log('Listening for webhooks'));
