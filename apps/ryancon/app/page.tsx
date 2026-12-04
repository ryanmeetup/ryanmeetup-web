// Components
import { Layout } from "@/components/navigation";
import { Hero, CommunityVoices } from "@/components/home";
import {
  buildPageMetadata,
  DEFAULT_IMAGE,
  SITE_DESCRIPTION,
  SITE_NAME,
} from "@/utils/metadata";

export const metadata = buildPageMetadata({
  title: SITE_NAME,
  description: SITE_DESCRIPTION,
  canonical: "/",
  image: DEFAULT_IMAGE,
});

const HomePage = () => {
  return (
    <Layout fullscreen>
      <Hero />
      <CommunityVoices />
    </Layout>
  );
};

export default HomePage;
