"use client";

import { useDatePicker } from "@ryansle/shared-utils/hooks";
import clsx from "clsx";
import { useId, useRef, useState } from "react";
import {
  FiCalendar,
  FiChevronDown,
  FiChevronLeft,
  FiChevronRight,
} from "react-icons/fi";
import { AnimatedCollapse } from "./AnimatedCollapse";
import { Input, type InputProps } from "./Input";

export type DateInputProps = Omit<
  InputProps,
  | "name"
  | "type"
  | "value"
  | "onChange"
  | "min"
  | "max"
  | "trailingAction"
  | "inputClassName"
> & {
  name?: string;
  /** `YYYY-MM-DD`, or "" for no date. */
  value: string;
  onChange: (date: string) => void;
  min?: string;
  max?: string;
};

const weekdays = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

const controlClasses =
  "rounded-lg transition focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-30 dark:focus-visible:ring-white/40";
const quietClasses = "hover:bg-black/10 dark:hover:bg-white/10";
const selectedClasses =
  "bg-black font-semibold text-white dark:bg-white dark:text-black";
const arrowClasses = clsx(
  controlClasses,
  quietClasses,
  "inline-flex size-10 shrink-0 items-center justify-center text-black/70 dark:text-white/70",
);
const footerClasses = clsx(
  controlClasses,
  quietClasses,
  "px-3 py-2 text-sm font-semibold",
);

/** A date field with a calendar. Touch screens keep their own picker when the field is tapped. */
const DateInput = ({
  name,
  value,
  onChange,
  min,
  max,
  required,
  disabled,
  readOnly,
  ...props
}: DateInputProps) => {
  const id = useId();
  const { calendar, ...picker } = useDatePicker({
    value,
    onChange,
    min,
    max,
    required,
    disabled,
    readOnly,
  });
  const [monthsOpen, setMonthsOpen] = useState(false);
  const monthsToggleRef = useRef<HTMLButtonElement>(null);

  return (
    <div className="min-w-0">
      <Input
        {...props}
        {...picker.inputProps}
        name={name ?? id}
        inputClassName="[&::-webkit-calendar-picker-indicator]:hidden"
        trailingAction={
          <button
            {...picker.triggerProps}
            aria-label={`${props.label}: open calendar`}
            className={clsx(
              controlClasses,
              quietClasses,
              "flex size-7 items-center justify-center sm:size-8",
            )}
          >
            <FiCalendar aria-hidden />
          </button>
        }
      />

      <div
        {...picker.popupProps}
        onToggle={(event) => {
          picker.popupProps.onToggle(event);
          if (event.newState === "closed") setMonthsOpen(false);
        }}
        className="inset-auto m-2 w-80 max-w-[calc(100vw-1rem)] rounded-xl border border-black/10 bg-white p-3 text-black shadow-xl outline-none [position-area:bottom_span-left] [position-try-fallbacks:flip-block] dark:border-white/10 dark:bg-[#181818] dark:text-white"
      >
        <div className="flex items-center justify-between gap-1">
          <button {...calendar.previousProps} className={arrowClasses}>
            <FiChevronLeft aria-hidden />
          </button>
          <button
            ref={monthsToggleRef}
            type="button"
            aria-expanded={monthsOpen}
            onClick={() => setMonthsOpen((open) => !open)}
            className={clsx(footerClasses, "inline-flex items-center gap-1.5")}
          >
            <span aria-live="polite">{calendar.label}</span>
            <FiChevronDown
              aria-hidden
              className={clsx(
                "transition-transform motion-reduce:transition-none",
                monthsOpen && "rotate-180",
              )}
            />
          </button>
          <button {...calendar.nextProps} className={arrowClasses}>
            <FiChevronRight aria-hidden />
          </button>
        </div>

        <div className="relative">
          <AnimatedCollapse
            open={monthsOpen}
            className="absolute inset-x-0 top-0 z-10"
          >
            <div className="min-h-70 bg-white p-1 dark:bg-[#181818]">
              <div className="flex items-center justify-between">
                <button
                  {...calendar.previousYearProps}
                  className={arrowClasses}
                >
                  <FiChevronLeft aria-hidden />
                </button>
                <span className="text-sm font-semibold">
                  {calendar.month.slice(0, 4)}
                </span>
                <button {...calendar.nextYearProps} className={arrowClasses}>
                  <FiChevronRight aria-hidden />
                </button>
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {calendar.months.map((month) => (
                  <button
                    key={month.month}
                    {...calendar.getMonthProps(month)}
                    onClick={() => {
                      calendar.goToMonth(month.month);
                      setMonthsOpen(false);
                      // The month's button is about to disappear.
                      monthsToggleRef.current?.focus();
                    }}
                    className={clsx(
                      controlClasses,
                      month.isShown ? selectedClasses : quietClasses,
                      "py-3 text-sm",
                    )}
                  >
                    {month.label}
                  </button>
                ))}
              </div>
            </div>
          </AnimatedCollapse>

          <div inert={monthsOpen}>
            <div
              aria-hidden
              className="grid grid-cols-7 py-1 text-center text-xs font-semibold text-black/70 dark:text-white/70"
            >
              {weekdays.map((weekday) => (
                <span key={weekday}>{weekday}</span>
              ))}
            </div>
            <div {...calendar.gridProps} className="grid grid-cols-7 gap-y-0.5">
              {calendar.weeks.flat().map((day) => (
                <button
                  key={day.date}
                  {...calendar.getDayProps(day)}
                  className={clsx(
                    controlClasses,
                    day.isSelected ? selectedClasses : quietClasses,
                    "mx-auto flex size-10 items-center justify-center text-sm",
                    day.isToday &&
                      !day.isSelected &&
                      "border border-black/50 font-semibold dark:border-white/50",
                    !day.inMonth &&
                      !day.isSelected &&
                      "text-black/50 dark:text-white/50",
                  )}
                >
                  {day.number}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-2 flex justify-between border-t border-black/10 pt-2 dark:border-white/10">
          {!required && (
            <button {...picker.clearProps} className={footerClasses}>
              Clear
            </button>
          )}
          <button
            {...picker.todayProps}
            className={clsx(footerClasses, "ml-auto")}
          >
            Today
          </button>
        </div>
      </div>
    </div>
  );
};

export { DateInput };
