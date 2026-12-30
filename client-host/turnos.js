// Trabajo largo a trocitos: la sala siguiente se monta mientras se juega, unos milisegundos por fotograma,
// para que el juego no dé tirones. Una sala urgente (la que ya se está viendo) se monta del tirón.
const TROZO_MS = 5;
let esperando = [];

// Una vez por fotograma: deja seguir a quien espera.
export function avanza() {
  const todos = esperando;
  esperando = [];
  for (const sigue of todos) sigue();
}

export class Turno {
  // vigente(): false si el trabajo ya no hace falta (la sala se quitó); entonces `cede` lanza un error.
  constructor(urgente, vigente = () => true) { Object.assign(this, { urgente, vigente, desde: performance.now() }); }
  // ¿Se ha gastado ya el trozo de este fotograma?
  tarde() { return !this.urgente && performance.now() - this.desde > TROZO_MS; }
  // Espera al fotograma siguiente (si es urgente, no espera).
  async cede() {
    if (!this.urgente) await new Promise((sigue) => esperando.push(sigue));
    if (!this.vigente()) throw new Error('trabajo cancelado');
    this.desde = performance.now();
  }
}
