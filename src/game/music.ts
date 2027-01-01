// Order of the embedded audio buffers and each loop's length in seconds.
export const music = [
  { name: 'meadow', seconds: 48 },
  { name: 'canyon', seconds: 32 },
  { name: 'castle', seconds: 32 },
  { name: 'boss', seconds: 32 },
] as const;
export type Track = (typeof music)[number]['name'];
