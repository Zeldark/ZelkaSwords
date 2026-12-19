// Genera docs/voz.md: la lista de frases para grabar con voz propia (sale de shared/voice.js).
// Uso: npm run voz
import fs from 'node:fs';
import { voiceLines } from '../shared/voice.js';

export function voiceDoc() {
  const rows = voiceLines().map((l, i) => `| ${i + 1} | \`${l.id}.mp3\` | ${l.who} | ${l.when} | ${l.text.replace(/\|/g, '\\|')} |`);
  return `# Frases para grabar con tu voz

Graba cada frase en un audio y guárdalo en \`assets/audio/voz/\` con el nombre de la segunda columna.
Vale \`.mp3\`, \`.m4a\` (la grabadora del iPhone), \`.wav\` u \`.ogg\`: solo tiene que coincidir el nombre.
Si falta alguna, el juego la dice con la voz del navegador, así que puedes grabarlas poco a poco.

Consejos:
- Un audio por frase, sin silencios largos al principio ni al final.
- Los jefes, con voz de malo (grave, exagerada). El narrador, como un presentador de la tele.
- Si cambias el texto de una frase en \`shared/content.js\`, vuelve a grabarla y ejecuta \`npm run voz\` para actualizar esta lista.

| Nº | Archivo | Quién | Cuándo suena | Frase |
| --- | --- | --- | --- | --- |
${rows.join('\n')}
`;
}

if (process.argv[1]?.endsWith('voz.mjs')) {
  fs.writeFileSync('docs/voz.md', voiceDoc());
  console.log(`docs/voz.md: ${voiceLines().length} frases`);
}
