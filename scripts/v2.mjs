// Arranca la sala de prueba de la v2 («El Retorno de Tragauvas»).
// Usa otro puerto y otra carpeta de personajes que la v1: se pueden tener las dos abiertas y
// los niveles de la fiesta no se tocan.
import os from 'node:os';
import path from 'node:path';

process.env.SALA_V2 = '1';
process.env.PORT ||= '3100';
process.env.DATA_DIR ||= process.platform === 'win32' && process.env.APPDATA
  ? path.join(process.env.APPDATA, 'ZelkaSwordsV2')
  : path.join(os.homedir(), '.zelkaswords-v2');
await import('../server/index.js');
