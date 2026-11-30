"use client";

// Components
import { Card, DisclosureCard, Heading, Text } from "@ryanmeetup/ui";

// Types
import type { FrequentlyAskedQuestion } from "@/lib/types";

type FAQProps = {
  data: FrequentlyAskedQuestion[];
  toggleable?: boolean;
  showTitle?: boolean;
  columns?: 1 | 2;
};

type FAQItemProps = {
  item: FrequentlyAskedQuestion;
  toggleable: boolean;
};

const FAQItem = (props: FAQItemProps) => {
  const { item, toggleable } = props;

  if (!toggleable) {
    return (
      <Card variant="soft" size="md">
        <div className="text-base font-semibold tracking-wide text-black sm:text-lg dark:text-white">
          {item.question}
        </div>
        <div className="mt-2 text-sm text-black/70 sm:text-base dark:text-white/70">
          {item.answer}
        </div>
      </Card>
    );
  }

  return (
    <DisclosureCard
      className="rounded-2xl border border-black/10 bg-white/80 p-4 shadow-sm dark:border-white/10 dark:bg-white/5"
      buttonClassName="flex w-full items-center justify-between gap-4 text-left text-lg font-semibold tracking-wide text-black transition hover:opacity-80 dark:text-white"
      panelClassName="pt-3"
      summary={item.question}
    >
      <Text className="text-sm text-black/70 sm:text-base dark:text-white/70">
        {item.answer}
      </Text>
    </DisclosureCard>
  );
};

const FAQ = (props: FAQProps) => {
  const { data, toggleable = false, showTitle = false, columns = 1 } = props;

  return (
    <section className="relative overflow-hidden">
      <div className="relative">
        {showTitle && (
          <div className="mx-auto mb-8 text-center">
            <Heading className="title text-4xl sm:text-5xl">
              Frequently Asked Questions
            </Heading>
            <Text className="mt-3 text-base text-black/70 dark:text-white/70">
              Everything you&apos;re probably wondering before meeting up with
              other Ryans.
            </Text>
          </div>
        )}

        {columns === 2 ? (
          <div className="grid gap-4 md:grid-cols-2 md:items-start">
            {[0, 1].map((column) => (
              <div key={column} className="space-y-4">
                {data
                  ?.filter((_, index) => index % 2 === column)
                  .map((item, index) => (
                    <FAQItem
                      key={`${column}-${index}`}
                      item={item}
                      toggleable={toggleable}
                    />
                  ))}
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            {data?.map((item, index) => (
              <FAQItem key={index} item={item} toggleable={toggleable} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export { FAQ };
