// Components
import NextLink from "next/link";
import NextImage from "next/image";
import { Button, Card, Heading, Text } from "@ryanmeetup/ui";

// Types
import type { Charity } from "@/lib/types";

// Utilities
import { convertImageUrl } from "@ryanmeetup/utils";

type DonationProps = {
  donation: Charity;
  color: string;
};

const Donation = (props: DonationProps) => {
  const { donation, color } = props;

  const { title, amount, href, avatars, hrefs } = donation;

  const parseCurrency = (amount: string) => {
    return parseFloat(amount.replace(/[^0-9.-]+/g, ""));
  };

  const fmt = (n: number) =>
    n.toLocaleString(undefined, {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    });

  return (
    <Card
      variant="soft"
      size="md"
      className="relative flex h-full flex-col overflow-hidden border border-black/10 bg-white/90 p-5 shadow-none ring-1 ring-black/10 sm:p-6 md:p-8 dark:border-white/10 dark:bg-white/5 dark:ring-white/10"
    >
      <div
        className="absolute inset-0 opacity-30"
        style={{
          background: `conic-gradient(from_140deg, ${color}33, transparent 65%)`,
        }}
      />
      <div className="relative flex h-full flex-col">
        <Heading
          className="mb-2 text-xl font-semibold tracking-tight text-black sm:text-xl md:text-2xl dark:text-white"
          variant="normal"
        >
          {title}
        </Heading>
        <div className="flex flex-1 items-center">
          <Text className="flex flex-wrap items-baseline gap-x-2 text-5xl font-extrabold tabular-nums">
            <span className={`text-4xl whitespace-nowrap ${color}`}>
              {fmt(parseCurrency(amount))}
            </span>
            <span className="mt-4 text-lg font-normal whitespace-nowrap text-black/70 xl:mt-0 dark:text-white/80">
              Raised to date
            </span>
          </Text>
        </div>
        <div className="mt-5 flex flex-col gap-3 sm:mt-6 sm:flex-row sm:items-center sm:justify-between">
          <Button.Link
            href={href}
            newTab
            size="sm"
            className="order-2 w-full sm:order-none sm:w-auto"
          >
            See organization
          </Button.Link>

          {avatars && hrefs && (
            <div className="order-1 flex flex-wrap justify-start gap-0 gap-2 -space-x-4 sm:order-none sm:flex-nowrap sm:justify-end">
              {avatars.map((avatar, index) => (
                <NextLink
                  key={index}
                  href={hrefs[index]}
                  target="_blank"
                  rel="noreferrer"
                >
                  <div className="timing relative h-8 w-8 overflow-hidden rounded-full ring-2 ring-black/15 hover:scale-110 dark:ring-white/20">
                    <NextImage
                      src={convertImageUrl(avatar) || "/ryanavatar.png"}
                      alt={avatar.fields.title}
                      className="object-cover"
                      fill
                      sizes="(min-width: 640px) 40px, 36px"
                    />
                  </div>
                </NextLink>
              ))}
            </div>
          )}
        </div>
      </div>
    </Card>
  );
};

export { Donation };
