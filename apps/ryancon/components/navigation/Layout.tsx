// Components
import { RyanMeetupFooter, SiteHeader, sitePaddingX } from "@ryanmeetup/ui";
import { FaTicket as Ticket } from "react-icons/fa6";
import { leftRoutes, rightRoutes } from "@/lib/constants";

// Types
import type { ReactNode } from "react";

type LayoutProps = {
  className?: string;
  headerClassName?: string;
  children: ReactNode;
  fullscreen?: boolean;
};

const Layout = (props: LayoutProps) => {
  const { className, headerClassName, children, fullscreen = false } = props;

  return (
    <main>
      <SiteHeader
        wordmark="RYANCON"
        routes={[...leftRoutes, ...rightRoutes]}
        cta={{
          href: "/register",
          label: "Get tickets",
          icon: <Ticket aria-hidden />,
        }}
        className={headerClassName}
        decoration={
          <div className="absolute top-16 -left-[305px] z-10 -rotate-45">
            <div className="flex h-6 w-200 items-center justify-center rounded-lg bg-red-500 px-2 py-6 text-center text-lg font-semibold uppercase">
              UNDER CONSTRUCTION
            </div>
          </div>
        }
      />
      <section
        className={`${className ?? ""} flex h-full flex-col text-white dark:bg-black dark:text-white ${"from-neutral-00 to-neutral-00 bg-white bg-gradient-to-b from-white to-neutral-200 dark:from-neutral-900 dark:to-black"} ${fullscreen ? "bg-black" : `py-8 ${sitePaddingX}`}`}
      >
        {children}
      </section>
      <RyanMeetupFooter
        className={sitePaddingX}
        builtWith={[
          { href: "https://vercel.com", label: "Vercel" },
          { href: "https://nextjs.org/", label: "Next.js" },
          { href: "https://react.dev/", label: "React" },
          { href: "https://www.typescriptlang.org/", label: "TypeScript" },
          { href: "https://tailwindcss.com/", label: "Tailwind CSS" },
          { href: "https://headlessui.com/", label: "Headless UI" },
          { href: "https://www.contentful.com/", label: "Contentful" },
        ]}
      />
    </main>
  );
};

export { Layout };
