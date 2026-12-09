## Running the end-to-end tests

The E2E tests use [Playwright](https://playwright.dev) to drive a real browser
(Chromium) through the app, covering the user journeys from signup through to
creating posts.

### Prerequisites

- Node and the project dependencies installed (`cd api && npm install`)
- A MongoDB instance reachable at the URL in your `.env.test` (see below)
- Playwright's browser, downloaded once:

  ```bash
  cd api
  npx playwright install chromium
  ```

### Set up `.env.test`

This file is git-ignored, so you need to create it once from the template:

```bash
cd api
cp .env.test.example .env.test
```

The database name in `MONGODB_URL` **must end in `_test`**. The E2E tests
delete data between runs, so they refuse to start if it doesn't. The unit tests
(`npm test`) read the same file.

### Run the tests

```bash
cd api
npm run test:e2e
```

Playwright starts its own API and frontend, so you don't need to start
anything first. They use different ports from the dev servers, so you can leave
your dev servers running:

|          | Dev  | E2E  |
| -------- | ---- | ---- |
| API      | 3000 | 3100 |
| Frontend | 5173 | 5174 |

Your development database is never touched. E2E data lives in the test
database named in `.env.test`.

### Troubleshooting

- **"E2E aborted: ... doesn't look like a test database"**: the database name
  in `.env.test` doesn't end in `_test`. Fix `MONGODB_URL`.
- **"port already in use"**: something else is running on 3100 or 5174. Stop
  it and re-run.
- **"Executable doesn't exist"**: you haven't downloaded the browser yet. Run
  `npx playwright install chromium`.
