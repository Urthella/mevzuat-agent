// What Node and the browser share about e5's vectors.
export const SIZE = 384;
/** The saved file starts with a hash of the model and passages. */
export const HASH = 32;

export const dot = (a: Float32Array, b: Float32Array) => a.reduce((s, x, i) => s + x * b[i], 0);

export function decode(file: Uint8Array): Float32Array[] {
  return Array.from({ length: (file.length - HASH) / SIZE }, (_, i) => {
    const v = Float32Array.from(Int8Array.from(file.subarray(HASH + i * SIZE, HASH + (i + 1) * SIZE)));
    const length = Math.hypot(...v);
    return v.map((x) => x / length);
  });
}
