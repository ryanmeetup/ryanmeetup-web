import { useSyncExternalStore } from "react";

const STORAGE_KEY = "bryanCheck";

const subscribe = (onChange: () => void) => {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
};

// Storage can be blocked or hold a value this hook did not write.
const readBryanCheck = () => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "false") === true;
  } catch {
    return false;
  }
};

// The server never knows, so the first render matches it and the stored answer
// takes over once hydrated, as it did when this read storage in an effect.
const useBryanChecker = () =>
  useSyncExternalStore(subscribe, readBryanCheck, () => false);

export default useBryanChecker;
