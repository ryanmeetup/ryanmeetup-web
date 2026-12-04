# RyanCon

The RyanCon site, built with Next.js and the shared Ryan Meetup packages. FAQs
and sponsors come from Contentful; the contact form sends through EmailJS.

## Local development

From the repository root:

```sh
npm install
npm run dev:ryancon
```

Open http://localhost:3003.

Create `apps/ryancon/.env.local` with:

| Variable                        | Used for                  |
| ------------------------------- | ------------------------- |
| `CONTENTFUL_SPACE_ID`           | FAQ and sponsor content   |
| `CONTENTFUL_ACCESS_TOKEN`       | FAQ and sponsor content   |
| `NEXT_PUBLIC_EMAIL_SERVICE_ID`  | Contact form              |
| `NEXT_PUBLIC_EMAIL_TEMPLATE_ID` | Contact form              |
| `NEXT_PUBLIC_EMAIL_USER_ID`     | Contact form (public key) |

## Checks

```sh
npm run lint --workspace=@ryanmeetup/ryancon
npm run build:ryancon
```
