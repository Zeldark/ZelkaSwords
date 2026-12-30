// ¿Estamos en la v2 («Caos en Nochevieja 2 - El Retorno de Tragauvas»)? La enciende scripts/v2.mjs
// con SALA_V2=1. En el navegador no hay variables de entorno: el servidor contesta a
// /shared/v2/activa.js con el valor que tenga él (server/index.js).
export const V2 = globalThis.process?.env?.SALA_V2 === '1';
