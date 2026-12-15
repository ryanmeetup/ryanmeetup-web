import { forwardRef } from "react";

// Types
import type { ChangeEventHandler, InputHTMLAttributes, ReactNode } from "react";
import {
  fieldControlBaseClasses,
  fieldControlHeightClasses,
  getFieldLabelClasses,
} from "./fieldStyles";

export type InputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "name" | "type" | "onChange"
> & {
  label: string;
  name: string;
  type?:
    | "text"
    | "email"
    | "password"
    | "url"
    | "number"
    | "date"
    | "time"
    | "datetime-local";
  onChange: ChangeEventHandler<HTMLInputElement>;
  ignoreColorMode?: boolean;
  leadingIcon?: ReactNode;
  trailingAction?: ReactNode;
  inputClassName?: string;
  error?: boolean;
  hideLabel?: boolean;
};

const Input = forwardRef<HTMLInputElement, InputProps>(
  (props: InputProps, ref) => {
    const {
      label,
      name,
      type = "text",
      onChange,
      placeholder,
      required = false,
      ignoreColorMode = false,
      leadingIcon,
      trailingAction,
      inputClassName,
      error = false,
      hideLabel = false,
      ...rest
    } = props;

    const iconPadding = leadingIcon ? "pl-10" : "";
    const actionPadding = trailingAction ? "pr-12" : "";
    // iOS Safari gives native date and time inputs an intrinsic minimum width
    // that overflows the field, and centres the value; reset both. Use flex
    // centering because display:block top-aligns the native value on iOS.
    // https://bugs.webkit.org/show_bug.cgi?id=139848
    const dateTimeClasses =
      type === "date" || type === "time" || type === "datetime-local"
        ? "flex min-w-0 appearance-none items-center text-left [&::-webkit-date-and-time-value]:text-left"
        : "";

    return (
      <div className="flex flex-col gap-2">
        <label
          className={`${hideLabel ? "sr-only" : getFieldLabelClasses(!ignoreColorMode)} ${error ? "!text-red-500 dark:!text-red-400" : ""}`}
          htmlFor={name}
        >
          <span>{label}</span>
          {required && <span className="shrink-0 text-red-500">*</span>}
        </label>
        <div className="relative">
          {leadingIcon && (
            <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-black/70 dark:text-white/70">
              {leadingIcon}
            </span>
          )}
          <input
            className={`${fieldControlBaseClasses} ${fieldControlHeightClasses} ${error ? "border-red-500 ring-2 ring-red-500/20 focus:border-red-500 focus:ring-red-500/25 dark:border-red-400 dark:focus:border-red-400 dark:focus:ring-red-400/25" : ""} ${iconPadding} ${actionPadding} ${dateTimeClasses} ${inputClassName ?? ""}`}
            id={name}
            name={name}
            placeholder={placeholder}
            onChange={onChange}
            required={required}
            aria-invalid={error || undefined}
            type={type}
            ref={ref}
            {...rest}
          />
          {trailingAction && (
            <div className="absolute top-1/2 right-2 -translate-y-1/2">
              {trailingAction}
            </div>
          )}
        </div>
      </div>
    );
  },
);

Input.displayName = "Input";

export { Input };
