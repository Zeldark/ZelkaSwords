// ¿Estamos en la v2 («Caos en Nochevieja 2 - El Retorno de Tragauvas»)? La enciende scripts/v2.mjs
// con SALA_V2=1. En el navegador, el servidor contesta a /shared/v2.js con el valor que toque
// (server/index.js), así que servidor, tele y móviles siempre están de acuerdo.
export const V2 = globalThis.process?.env?.SALA_V2 === '1';
