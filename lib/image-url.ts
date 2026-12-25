/** Adresse d'image acceptée : photo envoyée dans l'admin (https) ou photo fournie avec le site (/produits, /collections). */
export const isImageUrl = (u: unknown): u is string => typeof u === "string" && /^(https?:\/\/|\/(produits|collections)\/)/.test(u);
