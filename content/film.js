// The home film, moved by the customer's finger. `npm run film -- video.mp4` fills /public/film and writes FPS, FRAMES
// and VERSION here. The scenes are written by hand, in seconds of the video. No film yet: both lists stay empty.
export const FPS = 24;

// For each image of /public/film (000.webp, 001.webp…), its frame number in the original video.
export const FRAMES = [0, 4, 8, 11, 15, 18, 21, 25, 28, 31, 34, 37, 40, 43, 46, 49, 51, 53, 55, 57, 59, 61, 63, 64, 66, 67, 69, 70, 72, 73, 75, 78, 81, 83, 86, 88, 90, 92, 94, 95, 97, 99, 100, 101, 103, 104, 106, 107, 109, 111, 112, 114, 115, 117, 119, 122, 124, 127, 130, 134, 137, 140, 144, 147, 149, 150, 152, 153, 155, 156, 158, 159, 161, 163, 166, 168, 170, 172, 174, 176, 178, 179, 181, 182, 183, 185, 186, 187, 188, 191, 193, 195, 198, 200, 202, 205, 206, 208, 209, 210, 211, 212, 213, 214, 215, 216, 217, 218, 219, 220, 221, 222, 223, 225, 227, 228, 231, 234, 237, 241, 244, 248, 252, 255, 259, 263, 266, 269, 272, 274, 276, 278, 280, 281, 283, 285, 286, 288, 290, 292, 294, 296, 298, 301, 304, 306, 309, 312, 315, 318, 321, 324, 327, 330, 333, 336, 339, 341, 343, 345, 347, 349, 350, 352, 354, 355, 357, 359, 361, 364, 366, 369, 373, 376, 380, 384, 388, 392, 396, 399];

// Changes with the film: phones keep these files for a year.
export const VERSION = 'ebb55436';
export const filmFile = (name) => `/film/${name}?v=${VERSION}`;
export const filmImage = (index) => filmFile(`${String(index).padStart(3, '0')}.webp`);

// Columns and rows of motion.bin, for each pair of images: how things move from one image to the next.
export const MOTION = [12, 21];

/**
 * Une scène par collection, dans l'ordre du film.
 *   key   le lien (slug) de la collection montrée : nom, nombre de parfums et boutons viennent de l'admin
 *   hold  de quelle seconde à quelle seconde le produit est bien visible : son texte est à l'écran
 *   box   le produit dans l'image (gauche, haut, droite, bas, de 0 à 1) : jamais coupé, jamais sous le texte
 */
export const SCENES = [
    { key: 'femmes', hold: [0, 2.1], box: [0.17, 0.22, 0.82, 0.84] },
    { key: 'hommes', hold: [4.7, 6.2], box: [0.26, 0.2, 0.74, 0.79] },
    { key: 'unisexe', hold: [9.75, 11.1], box: [0.08, 0.26, 0.94, 0.79] },
    { key: 'coffrets', hold: [15.1, 16.63], box: [0.05, 0.3, 0.93, 0.74] },
];

/** Le rythme est calculé d'après les scènes. Pour le régler à la main : [[défilement, seconde], …]. */
export const PACE = null;
