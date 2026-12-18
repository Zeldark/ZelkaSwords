// Prueba de carga: conecta N móviles falsos que se mueven y atacan.
// Uso: npm run bots -- [número=7] [url=ws://localhost:3000/ws]
import WebSocket from 'ws';
import { MSG, encode, decode } from '../shared/protocol.js';
import { CLASSES, PAD_INPUT_RATE } from '../shared/config.js';

const count = Number(process.argv[2]) || 7;
const url = process.argv[3] || `ws://localhost:${process.env.PORT || 3000}/ws`;
const classes = Object.keys(CLASSES);

function startBot(i) {
  const ws = new WebSocket(url);
  let angle = Math.random() * Math.PI * 2;
  let timer = null;

  ws.on('open', () => ws.send(encode(MSG.HELLO, { role: 'pad' })));
  ws.on('message', (raw) => {
    const msg = decode(raw);
    if (!msg) return;
    if (msg.t === MSG.WELCOME) {
      ws.send(encode(MSG.JOIN, { mode: 'new', name: `Bot${i}`, cls: classes[i % classes.length] }));
    } else if (msg.t === MSG.JOINED) {
      console.log(`Bot${i} dentro (id ${msg.id}, color ${msg.colorIndex})`);
      let seq = 0;
      timer = setInterval(() => {
        // Paseo aleatorio con tendencia a subir (para cruzar la reja cuando se abre).
        angle += (Math.random() - 0.5) * 0.4;
        if (Math.random() < 0.02) angle = Math.PI / 2 + (Math.random() - 0.5);
        ws.send(encode(MSG.INPUT, {
          seq: ++seq,
          mx: +Math.cos(angle).toFixed(3),
          my: +Math.sin(angle).toFixed(3),
          attack: Math.random() < 0.1,
          dodge: Math.random() < 0.02,
          block: Math.random() < 0.05,
          special: Math.random() < 0.01,
        }));
        // De vez en cuando un elemento, para probar también los combos.
        if (Math.random() < 0.04) ws.send(encode(MSG.ELEMENT, { el: ['fire', 'ice', 'lightning', 'earth'][Math.floor(Math.random() * 4)] }));
      }, 1000 / PAD_INPUT_RATE);
    } else if (msg.t === MSG.REJECTED) {
      console.log(`Bot${i} rechazado: ${msg.reason}`);
    }
  });
  ws.on('close', () => { clearInterval(timer); console.log(`Bot${i} desconectado`); });
  ws.on('error', (e) => console.error(`Bot${i}: ${e.message}`));
}

console.log(`Conectando ${count} bots a ${url} (Ctrl+C para parar)`);
for (let i = 1; i <= count; i++) setTimeout(() => startBot(i), i * 150);
