import { FiSearch } from "react-icons/fi";
import { Input, type InputProps } from "./Input";
import { Spinner } from "./Spinner";

export type SearchInputProps = Omit<
  InputProps,
  "type" | "leadingIcon" | "trailingAction"
> & {
  /** Keeps the field at 32px inside a menu or popover. */
  compact?: boolean;
  /** True while the debounced query is still settling. */
  pending?: boolean;
  /** Announced while `pending`, e.g. "Loading contact results". */
  pendingLabel: string;
};

/**
 * The debounced search field every list and picker in the workspace shares.
 *
 * Pair it with `useSearchFilter`: the input value updates immediately while
 * filtering lags behind, and the spinner is what tells the reader that the
 * results they are looking at are one keystroke stale. Wrap the results below
 * in `PendingResults` with the same flag.
 */
const SearchInput = ({
  compact = false,
  pending = false,
  pendingLabel,
  hideLabel = true,
  inputClassName,
  ...props
}: SearchInputProps) => (
  <div className="relative">
    <Input
      {...props}
      hideLabel={hideLabel}
      leadingIcon={<FiSearch aria-hidden />}
      aria-busy={pending}
      inputClassName={`${pending ? "pr-10" : "pr-4"} ${compact ? "sm:!h-8" : ""} ${inputClassName ?? ""}`}
    />
    {pending && (
      <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-black/70 dark:text-white/70">
        <Spinner size={16} label={pendingLabel} />
      </span>
    )}
  </div>
);

export { SearchInput };
