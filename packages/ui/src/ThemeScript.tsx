// Runs before first paint, so a stored light choice never flashes dark. It
// mirrors applyTheme in ./theme and reads the same storage key.
const script = `
try {
  const theme = localStorage.getItem("theme") === "light" ? "light" : "dark";
  document.documentElement.classList.toggle("dark", theme === "dark");
  document.documentElement.style.colorScheme = theme;
} catch (_) {
  document.documentElement.classList.add("dark");
  document.documentElement.style.colorScheme = "dark";
}
`;

/**
 * Place in the root layout's <head>, with the request's CSP nonce when the
 * site sets one. Give <html> `className="dark"` and `suppressHydrationWarning`,
 * since this script may change both before React hydrates.
 */
export function ThemeScript({ nonce }: { nonce?: string }) {
  return <script nonce={nonce} dangerouslySetInnerHTML={{ __html: script }} />;
}
