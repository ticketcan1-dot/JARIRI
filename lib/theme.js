/** "#24323d" -> [0.141, 0.196, 0.239], pour le dessin du film. */
export const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
