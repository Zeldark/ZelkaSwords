// Utilidades de red: IP de la red local y primer puerto libre.
import os from 'node:os';
import net from 'node:net';

// Adaptadores que NO son la wifi/ethernet real (WSL, VirtualBox, Docker, VPN...).
const VIRTUAL_IFACE = /(vethernet|wsl|virtualbox|vbox|vmware|vmnet|docker|br-|veth|virbr|hyper-?v|tailscale|zerotier|wireguard|wg\d|tun|tap|utun|vpn|hamachi|loopback|bluetooth)/i;

function ipScore(ip) {
  if (ip.startsWith('192.168.')) return 3;
  if (ip.startsWith('10.')) return 2;
  const [a, b] = ip.split('.').map(Number);
  if (a === 172 && b >= 16 && b <= 31) return 1;
  return 0;
}

// Devuelve la IPv4 de la red local más probable. Se puede forzar con la variable HOST_IP.
export function getLanIp() {
  if (process.env.HOST_IP) return process.env.HOST_IP;
  const candidates = [];
  for (const [name, addrs] of Object.entries(os.networkInterfaces())) {
    if (VIRTUAL_IFACE.test(name)) continue;
    for (const a of addrs ?? []) {
      if (a.family !== 'IPv4' && a.family !== 4) continue;
      if (a.internal || a.address.startsWith('169.254.')) continue;
      candidates.push({ name, ip: a.address, score: ipScore(a.address) });
    }
  }
  candidates.sort((x, y) => y.score - x.score);
  return candidates[0]?.ip ?? '127.0.0.1';
}

// Intenta escuchar en `port`; si está ocupado, prueba el siguiente (hasta 20 intentos).
export function listenOnFreePort(server, port, attempts = 20) {
  return new Promise((resolve, reject) => {
    const tryPort = (p, left) => {
      const onError = (err) => {
        server.off('listening', onListening);
        if (err.code === 'EADDRINUSE' && left > 0) {
          console.warn(`Puerto ${p} ocupado, probando ${p + 1}...`);
          tryPort(p + 1, left - 1);
        } else reject(err);
      };
      const onListening = () => {
        server.off('error', onError);
        resolve(p);
      };
      server.once('error', onError);
      server.once('listening', onListening);
      server.listen(p, '0.0.0.0');
    };
    tryPort(port, attempts);
  });
}

// Comprueba si un puerto está libre (útil para scripts).
export function isPortFree(port) {
  return new Promise((resolve) => {
    const s = net.createServer().once('error', () => resolve(false));
    s.listen(port, () => s.close(() => resolve(true)));
  });
}
