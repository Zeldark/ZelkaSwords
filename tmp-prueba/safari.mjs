// Pasa el paquete entero por el Safari del Mac: WebDriver a pelo, sin nada del juego.
const W = (ms) => new Promise((r) => setTimeout(r, ms)), B = 'http://127.0.0.1:4444';
const call = async (m, u, b) => { const r = await fetch(B + u, { method: m, headers: { 'content-type': 'application/json' }, body: b && JSON.stringify(b) }); const { value } = await r.json(); if (!r.ok) throw new Error(`${u} ${value?.error} ${value?.message}`); return value; };
for (let i = 0; i < 30; i++) { try { await fetch('http://127.0.0.1:3000/info'); await call('GET', '/status'); break; } catch { await W(1000); } }
let ses;
for (let i = 0; !ses; i++) { try { ses = await call('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'safari' } } }); } catch (e) { console.log(e.message); if (i > 3) process.exit(1); await W(5000); } }
const { sessionId, capabilities } = ses;
console.log('Safari', capabilities.browserVersion);
const s = `/session/${sessionId}`, js = (x) => call('POST', `${s}/execute/sync`, { script: x, args: [] });
const click = async (css) => { const e = await call('POST', `${s}/element`, { using: 'css selector', value: css }); await call('POST', `${s}/element/${Object.values(e)[0]}/click`, {}); };
const until = async (x, sec) => { for (let i = 0; i < sec; i++) { if (await js(`return !!(${x})`)) return; await W(1000); } console.log('NO LLEGA:', x, await js('return document.body.innerText.slice(0,600)')); process.exit(1); };
const vis = (id) => `!document.getElementById('${id}').hidden`;
await call('POST', `${s}/url`, { url: 'http://localhost:3000/?corta' });
await until("!document.getElementById('go').disabled", 60); await click('#go');
await until(vis('s1'), 120); console.log('info', await js('return JSON.stringify(window.__info)')); await click('#s1 [data-v=ok]');
await until(vis('s2'), 20); await W(1000); await click('#s2 [data-v=si]');
await until(vis('s3'), 20);
const url = await js("return document.getElementById('url').textContent"); console.log(url, (await fetch(url)).status);
const ws = new WebSocket(url.replace('http', 'ws').replace(/\/m$/, '/movil'));
await new Promise((r, j) => { ws.onopen = r; ws.onerror = () => j(new Error('ws')); });
const rtt = []; ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.k === 'pong') rtt.push(performance.now() - m.c); };
const send = (m) => ws.send(JSON.stringify(m));
for (let i = 0; i < 60; i++) { send({ k: 'ping', c: performance.now() }); send({ k: 'mv', x: 0.9, y: 0.2, b: i > 30 }); await W(50); }
rtt.sort((a, b) => a - b); send({ k: 'ms', med: rtt[30], p95: rtt[56], n: rtt.length });
await until("!document.getElementById('done').disabled", 15); await click('#done');
await until(vis('s4'), 20); console.log(await js('return JSON.stringify(window.__result, null, 1)'));
process.exit(0);
