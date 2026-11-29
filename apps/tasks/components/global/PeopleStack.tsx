import { Avatar, MetaLabel, Tooltip } from "@ryanmeetup/ui";
import { FiUsers } from "react-icons/fi";

export type StackPerson = {
  id: string;
  full_name: string;
  avatar_url?: string | null;
};

const ringStyles = {
  card: "ring-white dark:ring-[#181818]",
  page: "ring-[#f1f2ef] dark:ring-[#101010]",
};

/**
 * Overlapping avatars for the first few people, a +N chip naming the rest,
 * and a dashed placeholder when there is nobody. `ring` matches the surface
 * the stack sits on so the overlaps read cleanly.
 */
export function PeopleStack({
  people,
  label,
  max = 3,
  size = "md",
  ring = "card",
  tooltipPlacement = "top",
}: {
  people: StackPerson[];
  /** Accessible name for the stack, e.g. "2 owners". */
  label: string;
  max?: number;
  size?: "sm" | "md";
  ring?: keyof typeof ringStyles;
  tooltipPlacement?: "top" | "bottom";
}) {
  const box = size === "sm" ? "h-6 w-6" : "h-8 w-8";
  if (people.length === 0) {
    return (
      <span
        className={`grid ${box} shrink-0 place-items-center rounded-full border border-dashed border-black/25 text-black/50 dark:border-white/25 dark:text-white/50`}
      >
        <FiUsers aria-hidden size={size === "sm" ? 12 : 14} />
      </span>
    );
  }
  const rest = people.slice(max);
  return (
    <div className="flex shrink-0 -space-x-2" aria-label={label}>
      {people.slice(0, max).map((person) => (
        <Tooltip
          key={person.id}
          content={person.full_name}
          placement={tooltipPlacement}
        >
          <Avatar
            name={person.full_name}
            src={person.avatar_url}
            size={size}
            className={`ring-2 ${ringStyles[ring]}`}
          />
        </Tooltip>
      ))}
      {rest.length > 0 && (
        <Tooltip
          content={rest.map((person) => person.full_name).join(", ")}
          placement={tooltipPlacement}
        >
          <span
            className={`relative grid ${box} shrink-0 place-items-center rounded-full border-2 border-white bg-black text-2xs font-bold text-white dark:border-[#181818] dark:bg-white dark:text-black`}
          >
            +{rest.length}
          </span>
        </Tooltip>
      )}
    </div>
  );
}

/** The "Owners" block on a project or category card: avatars, label and names. */
export function OwnerSummary({
  owners,
  showNames = true,
}: {
  owners: StackPerson[];
  showNames?: boolean;
}) {
  const names = owners.map((owner) => owner.full_name);
  return (
    <>
      <PeopleStack
        people={owners}
        label={`${owners.length} ${owners.length === 1 ? "owner" : "owners"}`}
      />
      <div className="min-w-0 flex-1">
        <MetaLabel size="2xs">Owners</MetaLabel>
        {owners.length === 0 ? (
          <p className="truncate text-xs font-medium text-black/70 dark:text-white/70">
            Unassigned
          </p>
        ) : (
          showNames && (
            <p
              className="truncate text-xs font-medium text-black/70 dark:text-white/70"
              title={names.join(", ")}
            >
              {names.slice(0, 3).join(", ")}
              {owners.length > 3 ? ` +${owners.length - 3}` : ""}
            </p>
          )
        )}
      </div>
    </>
  );
}
