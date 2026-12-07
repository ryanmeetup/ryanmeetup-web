# RyanMeetup.com

RyanMeetup.com is the official home of the Ryan Meetup — a community for people named Ryan. The goal is to bring Ryans together and (eventually) break the world record for the largest same‑name gathering (first name only).

Learn more, RSVP to events, and join the community:

- Website: https://ryanmeetup.com
- Instagram: https://www.instagram.com/ryanmeetup/
- Facebook: https://www.facebook.com/ryanmeetup/
- Join: https://www.ryanmeetup.com/join

## About The Ryan Meetup

What started as flyers on city streets turned into a global Ryan community. The Meetup now spans multiple chapters, traveling events, and annual flagship celebrations, all centered on connecting Ryans and building a fun, welcoming community.

## Key Features

- Upcoming and past events with RSVP links
- Chapter directory and local chapter pages
- Ryan Meetup world map
- Photo gallery and media archive
- Flyers and promotional assets
- Contact + newsletter signup
- Press, sponsors, and awards pages
- Light/dark theme support

## Tech Stack

- Next.js (App Router) + React
- TypeScript
- Tailwind CSS
- Headless UI
- Contentful (content/data)
- Mapbox (map rendering)
- EmailJS (contact form)
- Vercel (deployment)
- Playwright (e2e tests)

## Getting Started

From the repository root:

```sh
npm install
npm run dev:ryanmeetup
```

Open http://localhost:3001.

## Environment Variables

Create `apps/ryanmeetup/.env.local` with:

| Variable                        | Used for                  |
| ------------------------------- | ------------------------- |
| `CONTENTFUL_SPACE_ID`           | Site content              |
| `CONTENTFUL_ACCESS_TOKEN`       | Site content              |
| `NEXT_PUBLIC_MAPBOX_TOKEN`      | Maps                      |
| `NEXT_PUBLIC_EMAIL_SERVICE_ID`  | Contact form              |
| `NEXT_PUBLIC_EMAIL_TEMPLATE_ID` | Contact form              |
| `NEXT_PUBLIC_EMAIL_USER_ID`     | Contact form (public key) |

These are only needed for specific features:

| Variable                                               | Used for                                                                         |
| ------------------------------------------------------ | -------------------------------------------------------------------------------- |
| `MAPBOX_GEOCODING_TOKEN`                               | Baseball page location search, when the public Mapbox token is restricted by URL |
| `SHOPIFY_STORE_DOMAIN`, `SHOPIFY_STOREFRONT_API_TOKEN` | Baseball page merch                                                              |
| `CONTENTFUL_MANAGEMENT_TOKEN`, `CRON_SECRET`           | [Partiful event sync](docs/partiful-sync.md)                                     |
| `KIT_API_KEY`, `KIT_FORM_ID`, plus the two above       | [Weekly chapter email](docs/chapter-digest.md)                                   |

## Checks

From the repository root:

```sh
npm run lint --workspace=@ryanmeetup/ryanmeetup
npm run test:e2e --workspace=@ryanmeetup/ryanmeetup
npm run build:ryanmeetup
```

The Playwright tests start their own server and use fixture content, so they need
no credentials.

## Credits

- [Matt Sichterman](https://www.msich.dev/) — original domain + early scaffolding
- [Ryan Le](https://ryanle.dev/) — design + development
- [Lorena Pereira](https://lorenapereira.com/) — home page redesign
