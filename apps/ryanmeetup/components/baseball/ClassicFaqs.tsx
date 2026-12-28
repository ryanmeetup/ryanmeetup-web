import { SectionHeader } from "@ryanmeetup/ui";

import { FAQ } from "@/components/home";
import type { FrequentlyAskedQuestion } from "@/lib/types";

type ClassicFaqsProps = {
  faqs: FrequentlyAskedQuestion[];
};

/** Classic questions from Contentful; the page skips it while there are none. */
const ClassicFaqs = ({ faqs }: ClassicFaqsProps) => (
  <section id="faq" className="scroll-mt-28 space-y-6">
    <SectionHeader title="Frequently asked questions" />
    {/* A lone question would leave half of a two-column grid empty. */}
    <FAQ data={faqs} columns={faqs.length > 1 ? 2 : 1} toggleable />
  </section>
);

export { ClassicFaqs };
