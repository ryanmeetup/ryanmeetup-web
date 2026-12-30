import { Button, Card, Heading, Text } from "@ryanmeetup/ui";
import { BiMailSend as Send } from "react-icons/bi";

import { monthlyBacker } from "@/lib/sponsorship-program";
import { contactHrefs } from "@/utils/contact";

type MonthlyBackerOptionProps = {
  /** Names of the businesses backing Ryan Meetup right now. */
  currentBackers: string[];
};

const MonthlyBackerOption = ({ currentBackers }: MonthlyBackerOptionProps) => (
  <section
    id="monthly-backers"
    className="@container scroll-mt-28"
    aria-labelledby="monthly-backer-heading"
  >
    <Card
      variant="soft"
      size="lg"
      className="grid gap-6 @2xl:grid-cols-2 @2xl:gap-8"
    >
      <div className="space-y-4">
        <Heading
          id="monthly-backer-heading"
          className="title text-2xl sm:text-3xl"
          size="h2"
        >
          Back the Ryans every month
        </Heading>
        <div className="space-y-1">
          <p className="text-lg font-semibold text-black dark:text-white">
            ${monthlyBacker.price}/month
          </p>
          <Text className="text-sm text-black/70 dark:text-white/70">
            {monthlyBacker.minimumTerm}
          </Text>
        </div>
        <Text className="text-sm leading-6 text-black/70 dark:text-white/70">
          {monthlyBacker.summary}
        </Text>
        {currentBackers.length > 0 && (
          <Text className="text-sm leading-6 text-black/70 dark:text-white/70">
            Currently backed by {currentBackers.join(", ")}.
          </Text>
        )}
        <Button.Link
          href={contactHrefs.partnershipsMonthlyBacker}
          leftIcon={<Send className="h-4 w-4" />}
          variant="secondary"
          size="md"
          newTab={false}
          className="w-full sm:w-auto"
        >
          Become a Monthly Backer
        </Button.Link>
      </div>

      <div className="space-y-4">
        <ul className="space-y-3">
          {monthlyBacker.deliverables.map((deliverable) => (
            <li
              key={deliverable}
              className="flex items-start gap-3 text-sm leading-6 text-black/70 dark:text-white/70"
            >
              <span
                aria-hidden
                className="mt-2 h-2 w-2 shrink-0 rounded-full bg-black/65 dark:bg-white/65"
              />
              <span>{deliverable}</span>
            </li>
          ))}
        </ul>
        <Text className="border-t border-black/10 pt-4 text-xs leading-5 text-black/70 dark:border-white/10 dark:text-white/70">
          {monthlyBacker.terms}
        </Text>
      </div>
    </Card>
  </section>
);

export { MonthlyBackerOption };
