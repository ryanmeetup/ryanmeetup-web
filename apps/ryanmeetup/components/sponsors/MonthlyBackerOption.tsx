import { Button, Card, Heading, Text } from "@ryanmeetup/ui";
import { BiMailSend as Send } from "react-icons/bi";
import { FaCheck as Check } from "react-icons/fa";

import { monthlyBacker } from "@/lib/sponsorship-program";
import { contactHrefs } from "@/utils/contact";

/** The recurring offer, shown under the businesses already backing us. */
const MonthlyBackerOption = () => (
  <section
    id="monthly-backers"
    // The open sponsor spot above links here.
    data-smooth-anchors
    className="@container scroll-mt-28"
    aria-labelledby="monthly-backer-heading"
  >
    <Card variant="solid" size="lg" className="space-y-6 sm:p-8">
      <div className="grid gap-8 @3xl:grid-cols-2 @3xl:gap-12">
        <div className="flex flex-col gap-6">
          <div className="space-y-3">
            <Heading
              id="monthly-backer-heading"
              className="title text-3xl text-balance sm:text-4xl"
              size="h2"
            >
              Back the Ryans every month
            </Heading>
            <Text className="text-base text-black/70 dark:text-white/70">
              {monthlyBacker.summary}
            </Text>
          </div>
          <div className="space-y-2">
            <p className="text-black dark:text-white">
              <span className="font-cooper text-5xl leading-none tracking-wider sm:text-6xl">
                ${monthlyBacker.price}
              </span>{" "}
              <span className="font-semibold">a month</span>
            </p>
            <Text className="text-sm text-black/70 dark:text-white/70">
              {monthlyBacker.minimumTerm}
            </Text>
          </div>
          <Button.Link
            href={contactHrefs.monthlyBacker}
            leftIcon={<Send className="h-4 w-4" />}
            variant="primary"
            size="md"
            newTab={false}
            fullWidth
            className="@3xl:mt-auto"
          >
            Become a Monthly Backer
          </Button.Link>
        </div>

        <div className="space-y-4">
          <Heading className="title text-xl" size="h3">
            What you get
          </Heading>
          <ul className="space-y-3">
            {monthlyBacker.deliverables.map((deliverable) => (
              <li
                key={deliverable}
                className="flex items-start gap-3 text-sm leading-6 text-black/80 dark:text-white/80"
              >
                <Check
                  aria-hidden
                  className="mt-1.5 h-3 w-3 shrink-0 text-black dark:text-white"
                />
                <span>{deliverable}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <Text className="border-t border-black/10 pt-4 text-xs leading-5 text-black/70 dark:border-white/10 dark:text-white/70">
        {monthlyBacker.terms}
      </Text>
    </Card>
  </section>
);

export { MonthlyBackerOption };
