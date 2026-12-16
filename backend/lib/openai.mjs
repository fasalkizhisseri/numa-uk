// Minimal OpenAI client using Node's built-in http/https modules (Node 20+).
// Not fetch(): fetch gives up when the answer takes longer than 5 minutes (big 50-question papers),
// which showed up as "Could not reach the AI service". Our own timeout below is the only limit.
// The key is read only from the server environment and never returned or logged.
import http from 'node:http';
import https from 'node:https';
import { HttpError } from './util.mjs';

function postRaw(url, headers, body, signal) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const data = Buffer.from(body);
    const req = (u.protocol === 'http:' ? http : https).request(u, { method: 'POST', headers: { ...headers, 'Content-Length': data.length }, signal }, res => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => {
        const text = Buffer.concat(chunks).toString('utf8');
        resolve({ ok: res.statusCode >= 200 && res.statusCode < 300, status: res.statusCode, json: async () => JSON.parse(text) });
      });
      res.on('error', reject);
    });
    req.on('error', reject);
    req.end(data);
  });
}

export class OpenAIClient {
  constructor({ apiKey, baseUrl, model, timeoutMs }) {
    this.apiKey = apiKey; this.baseUrl = (baseUrl || 'https://api.openai.com/v1').replace(/\/$/, '');
    this.model = model; this.timeoutMs = timeoutMs; this.calls = 0;
  }
  get configured() { return !!this.apiKey; }

  async post(pathname, body, timeoutMs = this.timeoutMs) {
    if (!this.apiKey) throw new HttpError(503, 'AI is not configured on the server (OPENAI_API_KEY missing).');
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    this.calls++;
    let r;
    try {
      r = await postRaw(this.baseUrl + pathname, { 'Authorization': `Bearer ${this.apiKey}`, 'Content-Type': 'application/json' }, JSON.stringify(body), ctrl.signal);
    } catch (e) {
      if (e.name === 'AbortError' || ctrl.signal.aborted) throw new HttpError(504, `The AI service did not answer within ${Math.round(timeoutMs / 1000)} seconds. Please try again, or ask for fewer questions.`);
      const code = (e && (e.code || (e.cause && e.cause.code))) || '';
      throw new HttpError(502, `Could not reach the AI service${code ? ' (' + code + ')' : ''}. Check the internet connection and try again.`);
    } finally { clearTimeout(timer); }
    let j = null; try { j = await r.json(); } catch { /* ignore */ }
    if (!r.ok) {
      const msg = j && j.error && j.error.message ? String(j.error.message).slice(0, 300) : `HTTP ${r.status}`;
      if (r.status === 429) {
        const code = j && j.error && (j.error.code || j.error.type) || '';
        if (/insufficient_quota|billing/i.test(code + ' ' + msg)) throw new HttpError(503, 'OpenAI says the account has no usable credit for this API key (insufficient_quota). Check platform.openai.com → Billing (credit balance) and that the key belongs to the same organisation/project that has the credit.');
        if (/tokens per min|TPM|Request too large/i.test(msg)) throw new HttpError(503, 'This textbook PDF is too big for your OpenAI account’s per-minute limit. Try a smaller PDF, or wait 1 minute and try again. OpenAI said: ' + msg);
        throw new HttpError(503, 'OpenAI rate limit reached – wait a minute and try again. OpenAI said: ' + msg);
      }
      if (r.status === 401) throw new HttpError(503, 'The server AI key is invalid. The administrator must update OPENAI_API_KEY.');
      throw new HttpError(502, 'AI service error: ' + msg);
    }
    return j;
  }

  static outputText(resp) {
    if (resp && typeof resp.output_text === 'string') return resp.output_text;
    const parts = [];
    for (const item of (resp && resp.output) || []) for (const c of item.content || []) if (c.type === 'output_text' && c.text) parts.push(c.text);
    return parts.join('');
  }

  async respond({ input, instructions, json = false, maxOutputTokens = 6000, timeoutMs }) {
    const body = { model: this.model, input, max_output_tokens: maxOutputTokens };
    if (instructions) body.instructions = instructions;
    if (json) body.text = { format: { type: 'json_object' } };
    const resp = await this.post('/responses', body, timeoutMs);
    return OpenAIClient.outputText(resp);
  }

  // Free moderation endpoint – used on child chat input/output.
  async flagged(text) {
    try {
      const j = await this.post('/moderations', { model: 'omni-moderation-latest', input: String(text).slice(0, 8000) }, 15000);
      return !!(j && j.results && j.results[0] && j.results[0].flagged);
    } catch { return false; } // moderation outage should not block learning; the system prompt still applies
  }
}
