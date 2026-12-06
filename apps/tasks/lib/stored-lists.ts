/** A list of ids saved in the browser, or `undefined` when what is saved is not one. */
export function parseStringList(stored: unknown) {
  return Array.isArray(stored) &&
    stored.every((item) => typeof item === "string")
    ? stored
    : undefined;
}
