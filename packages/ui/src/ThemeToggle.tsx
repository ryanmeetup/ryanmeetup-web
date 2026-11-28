"use client";

import { FiMoon, FiSun } from "react-icons/fi";
import { IconButton } from "./IconButton";
import { useTheme } from "./theme";
import { Tooltip } from "./Tooltip";

export type ThemeToggleProps = {
  className?: string;
};

/**
 * Switches between light and dark through ThemeProvider. The icons swap by CSS
 * on the theme class, so the button renders on the server without waiting
 * for the client to learn the theme.
 */
export function ThemeToggle({ className }: ThemeToggleProps) {
  const { theme, setTheme } = useTheme();

  return (
    <Tooltip content="Toggle color theme">
      <IconButton
        tooltip={false}
        label="Toggle color theme"
        size="md"
        className={className}
        onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
      >
        <FiMoon className="block dark:hidden" aria-hidden />
        <FiSun className="hidden dark:block" aria-hidden />
      </IconButton>
    </Tooltip>
  );
}
