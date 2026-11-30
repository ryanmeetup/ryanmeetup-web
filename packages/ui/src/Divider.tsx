// Utilities
import clsx from "clsx";

export type DividerProps = {
  className?: string;
  margins?: "sm" | "md" | "lg" | "xl";
};

const Divider = (props: DividerProps) => {
  const { className = "", margins = "lg" } = props;

  const renderMargin = (margins: string) => {
    return clsx([
      margins === "xl" && "my-16",
      margins === "lg" && "my-8",
      margins === "md" && "my-4",
      margins === "sm" && "my-2",
    ]);
  };

  return (
    <div
      className={`${className} ${renderMargin(margins)} border-t border-black/10 dark:border-white/10`}
    />
  );
};

export { Divider };
