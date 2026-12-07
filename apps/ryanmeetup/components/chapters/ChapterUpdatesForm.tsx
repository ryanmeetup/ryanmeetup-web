"use client";

import { useState, useTransition } from "react";
import type { FormEvent } from "react";
import {
  Button,
  Card,
  ErrorCallout,
  FormStatus,
  Heading,
  Input,
  MultiSelect,
  Text,
} from "@ryanmeetup/ui";
import { FaEnvelope as Envelope } from "react-icons/fa6";
import { followChapters } from "@/actions/followChapters";

type ChapterUpdatesFormProps = {
  /** Active chapters a visitor can follow. */
  chapters: { city: string; slug: string }[];
  /** The chapter whose page this is; selected to start with. */
  chapter: { city: string; slug: string };
};

const ChapterUpdatesForm = ({ chapters, chapter }: ChapterUpdatesFormProps) => {
  const [email, setEmail] = useState("");
  const [selected, setSelected] = useState([chapter.slug]);
  const [website, setWebsite] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    if (selected.length === 0) {
      setError("Pick at least one chapter to follow.");
      return;
    }
    startTransition(async () => {
      const result = await followChapters({
        email,
        chapters: selected,
        website,
      });
      if (result.ok) setDone(true);
      else setError(result.error);
    });
  };

  return (
    <Card variant="soft" size="md">
      <Heading className="title text-xl" size="h3">
        Get {chapter.city} updates
      </Heading>
      <Text className="mt-1 text-sm text-black/70 dark:text-white/70">
        One email on Mondays when the chapter lists something new, plus any new
        national events. Skips weeks with nothing new.
      </Text>

      {done ? (
        <FormStatus
          className="mt-4"
          title="Check your inbox"
          icon={<Envelope aria-hidden className="h-5 w-5" />}
        >
          New here? Confirm your email and you&apos;re in.
        </FormStatus>
      ) : (
        <form onSubmit={submit} className="mt-4 space-y-4">
          <div className="grid gap-4 2xl:grid-cols-2">
            <Input
              label="Email"
              name="chapter-updates-email"
              type="email"
              autoComplete="email"
              placeholder="ryan@example.com"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
            <MultiSelect
              label="Chapters"
              required
              options={chapters.map(({ city, slug }) => ({
                label: city,
                value: slug,
              }))}
              value={selected}
              onChange={setSelected}
              placeholder="Pick chapters"
              searchPlaceholder="Search by city..."
            />
          </div>

          {/* Honeypot: hidden from people and assistive tech, filled by bots. */}
          <div aria-hidden className="hidden">
            <label htmlFor="chapter-updates-website">Website</label>
            <input
              id="chapter-updates-website"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(event) => setWebsite(event.target.value)}
            />
          </div>

          <ErrorCallout>{error}</ErrorCallout>

          <div className="w-full sm:w-fit">
            <Button
              type="submit"
              variant="primary"
              size="md"
              fullWidth
              loading={pending}
              loadingText="Signing you up..."
            >
              Follow
            </Button>
          </div>
        </form>
      )}
    </Card>
  );
};

export { ChapterUpdatesForm };
