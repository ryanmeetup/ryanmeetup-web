// Components
import { Layout } from "@/components/navigation";
import { PageNotFound } from "@/components/global";

// Types
import type { Metadata } from "next";

// No canonical or og:url: a missing page has no address of its own, and pointing
// either at the home page reads as a soft 404. Next.js adds noindex itself.
export const metadata: Metadata = {
  title: "Page not found",
  description:
    "We couldn’t find this page. Find a meetup or head back to Ryan Meetup.",
};

const NotFoundPage = () => {
  return (
    <Layout>
      <PageNotFound />
    </Layout>
  );
};

export default NotFoundPage;
