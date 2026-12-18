// Utilidades de red: IP de la red local y primer puerto libre.
import os from 'node:os';
import net from 'node:net';
import { exec } from 'node:child_process';

// Adaptadores que NO son la wifi/ethernet real (WSL, VirtualBox, Docker, VPN...).
const VIRTUAL_IFACE = /(vethernet|wsl|virtualbox|vbox|vmware|vmnet|docker|br-|veth|virbr|hyper-?v|tailscale|zerotier|wireguard|wg\d|tun|tap|utun|vpn|hamachi|loopback|bluetooth)/i;

function ipScore(ip) {
  if (ip.startsWith('192.168.')) return 3;
  if (ip.startsWith('10.')) return 2;
  const [a, b] = ip.split('.').map(Number);
  if (a === 172 && b >= 16 && b <= 31) return 1;
  return 0;
}

// Todas las IPv4 de red local, de más a menos probable: wifi/ethernet de casa primero
// y los adaptadores virtuales (WSL, VirtualBox, Docker, VPN...) al final.
// HOST_IP fuerza una IP concreta (va la primera).
export function getLanIps() {
  const candidates = [];
  for (const [name, addrs] of Object.entries(os.networkInterfaces())) {
    for (const a of addrs ?? []) {
      if (a.family !== 'IPv4' && a.family !== 4) continue;
      if (a.internal || a.address.startsWith('169.254.')) continue;
      const score = ipScore(a.address) - (VIRTUAL_IFACE.test(name) ? 100 : 0);
      candidates.push({ name, ip: a.address, score });
    }
  }
  candidates.sort((x, y) => y.score - x.score);
  const ips = candidates.map((c) => c.ip);
  if (process.env.HOST_IP) ips.unshift(process.env.HOST_IP);
  const unique = [...new Set(ips)];
  return unique.length ? unique : ['127.0.0.1'];
}

// La IP más probable de la red local (la que sale en el QR al arrancar).
export function getLanIp() {
  return getLanIps()[0];
}

// Abre el navegador del sistema (lo usan Jugar.bat e iniciar-mac.command con ABRIR=1).
export function openBrowser(url) {
  const cmd = process.platform === 'win32' ? `start "" "${url}"`
    : process.platform === 'darwin' ? `open "${url}"` : `xdg-open "${url}"`;
  exec(cmd, () => {});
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
