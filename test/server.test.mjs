import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import test from 'node:test';

test('beatapi-pixverse-v7-mcp stdio initialize, tools/list, specs, billable seconds, and reference validation pass', async () => {
  const child = spawn(process.execPath, ['dist/index.js'], {
    stdio: ['pipe', 'pipe', 'pipe'],
    env: { ...process.env, BEATAPI_API_KEY: '' },
  });
  let buf = '';
  const pending = new Map();
  child.stdout.setEncoding('utf8');
  child.stdout.on('data', (chunk) => {
    buf += chunk;
    const lines = buf.split('\n');
    buf = lines.pop() ?? '';
    for (const line of lines) {
      if (!line.trim()) continue;
      const msg = JSON.parse(line);
      if (msg.id !== undefined && pending.has(msg.id)) {
        const fn = pending.get(msg.id);
        pending.delete(msg.id);
        fn(msg);
      }
    }
  });
  let id = 1;
  const call = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const reqId = id++;
      const t = setTimeout(() => reject(new Error('timeout ' + method)), 8000);
      pending.set(reqId, (msg) => {
        clearTimeout(t);
        resolve(msg);
      });
      child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: reqId, method, params }) + '\n');
    });
  try {
    const init = await call('initialize', {
      protocolVersion: '2024-11-05',
      capabilities: {},
      clientInfo: { name: 'test', version: '1.0' },
    });
    assert.equal(init.result.serverInfo.name, 'beatapi-pixverse-v7-mcp');
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized', params: {} }) + '\n');

    const list = await call('tools/list');
    const names = list.result.tools.map((t) => t.name);
    assert.ok(names.includes('pixverse_v7_generate_video'));
    assert.ok(names.includes('pixverse_v7_image_to_video'));
    assert.ok(names.includes('pixverse_v7_video_reference'));
    assert.ok(names.includes('pixverse_v7_get_task'));
    assert.ok(names.includes('pixverse_v7_upload_file'));
    assert.ok(names.includes('pixverse_v7_pricing_and_specs'));
    assert.ok(names.includes('pixverse_v7_estimate_billable_seconds'));

    const specs = await call('tools/call', { name: 'pixverse_v7_pricing_and_specs', arguments: {} });
    assert.equal(specs.result.isError, undefined);
    const parsed = JSON.parse(specs.result.content[0].text);
    assert.equal(parsed.defaultModel, 'pixverse-v7');
    assert.equal(parsed.duration.min, 4);
    assert.equal(parsed.duration.max, 60);
    assert.deepEqual(parsed.resolutions, ['480p', '720p', '1080p', '2K']);
    assert.deepEqual(parsed.aspectRatios, ['16:9', '9:16', '1:1', '4:3', '3:4', '3:2', '2:3']);

    // Reference-driven guard: text-only call must fail with isError=true before calling gateway
    const textOnly = await call('tools/call', {
      name: 'pixverse_v7_generate_video',
      arguments: { prompt: 'No reference provided', duration: 5 },
    });
    assert.equal(textOnly.result.isError, true);
    assert.match(textOnly.result.content[0].text, /reference-driven/i);

    // Billable seconds calculation: 5s + ceil(1.2 + 1.3) = 8s
    const est = await call('tools/call', {
      name: 'pixverse_v7_estimate_billable_seconds',
      arguments: { duration: 5, resolution: '720p', reference_video_seconds: [1.2, 1.3], rate_per_second_usd: 0.1 },
    });
    assert.equal(est.result.isError, undefined);
    const estParsed = JSON.parse(est.result.content[0].text);
    assert.equal(estParsed.reference_video_billed_seconds, 3);
    assert.equal(estParsed.billable_seconds, 8);
    assert.equal(estParsed.estimated_total_usd, 0.8);

    // Reference videos longer than duration must return isError=true
    const badEst = await call('tools/call', {
      name: 'pixverse_v7_estimate_billable_seconds',
      arguments: { duration: 5, resolution: '720p', reference_video_seconds: [3.5, 2.5] },
    });
    assert.equal(badEst.result.isError, true);
  } finally {
    child.kill('SIGTERM');
  }
});
