const hex = (n, length) => n.toString(16).padStart(length, '0');

/**
 * An id for something about to be saved, in the shape MongoDB uses. The app sends it along, so
 * when the answer gets lost and the same thing is saved again, the server knows it has it.
 */
export function newId() {
  const random = crypto.getRandomValues(new Uint8Array(8));
  return hex(Math.floor(Date.now() / 1000), 8) + [...random].map((n) => hex(n, 2)).join('');
}
