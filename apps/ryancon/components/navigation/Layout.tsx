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
          <div className="absolute top-16 -left-[305px] -rotate-45 z-10">
            <div className="px-2 text-center rounded-lg font-semibold uppercase w-200 h-6 flex items-center justify-center bg-red-500 text-lg py-6">
              UNDER CONSTRUCTION
            </div>
          </div>
        }
      />
      <section
        className={`${className ?? ""}
                    text-white h-full flex flex-col dark:bg-black dark:text-white
                    ${"bg-white from-white bg-gradient-to-b from-neutral-00 to-neutral-200 to-neutral-00 dark:from-neutral-900 dark:to-black"}
                    ${fullscreen ? "bg-black" : `py-8 ${sitePaddingX}`}`}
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
