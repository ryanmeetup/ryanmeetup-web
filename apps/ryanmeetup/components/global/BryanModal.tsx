"use client";

import { useState } from "react";

// Components
import { Checkbox, Modal, ModalActions } from "@ryanmeetup/ui";

// Utilities
import { useRouter } from "next/navigation";

const BryanModal = () => {
  const localStorageKey = "bryanCheck";
  const checkboxId = "bryan-check";

  // Only visitors who have not confirmed see this, so the box starts empty.
  const [isChecked, setIsChecked] = useState(false);
  const handleChange = (checked: boolean) => {
    setIsChecked(checked);
    try {
      localStorage.setItem(localStorageKey, JSON.stringify(checked));
    } catch {
      // Blocked storage only means the question comes back next visit.
    }
  };
  const [showModal, setShowModal] = useState<boolean>(true);

  const router = useRouter();

  return (
    <Modal
      open={showModal}
      setIsOpen={setShowModal}
      title="Welcome to the Ryan Meetup."
      closable={false}
      actions={
        <ModalActions
          cancelLabel="Leave"
          confirmDisabled={!isChecked}
          confirmLabel="Continue"
          onCancel={() => router.push("/goodbye")}
          onConfirm={() => setShowModal(false)}
        />
      }
    >
      <div className="flex items-start gap-3 rounded-xl border border-black/10 bg-white/80 p-4 text-black/80 dark:border-white/15 dark:bg-white/10 dark:text-white/80">
        <Checkbox
          id={checkboxId}
          className="mt-0.5"
          checked={isChecked}
          onChange={(event) => handleChange(event.target.checked)}
        />
        <label
          className="cursor-pointer text-sm font-semibold tracking-wide"
          htmlFor={checkboxId}
        >
          I certify my name is not Bryan or Brian.
        </label>
      </div>
    </Modal>
  );
};

export { BryanModal };
