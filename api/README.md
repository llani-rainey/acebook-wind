## Running the end-to-end tests

The E2E tests use [Playwright](https://playwright.dev) to drive a real browser
(Chromium) through the app. They cover signup, login and logout, blocking
logged-out visitors from protected pages, creating posts, liking posts, and
adding, editing and deleting comments.

### Prerequisites

- Node and the project dependencies installed (`cd api && npm install`)
- A MongoDB instance reachable at the URL in `api/.env.test`
- Playwright's browser, downloaded once:

  ```bash
  cd api
  npx playwright install chromium
  ```

### Test environment file

`api/.env.test` is committed on purpose, so the tests (and CI) work without any
setup. It must only ever contain test-only values: a local database, a
throwaway `JWT_SECRET` and nothing real. Never put real credentials in it.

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

### E2E tests in CI

The `CI Pipeline` GitHub Actions workflow runs the E2E tests on every pull
request to `main` and on every push to `main`. The job is called **E2E tests
(Playwright)** and runs after the API and frontend jobs have passed. In CI,
failed tests are retried twice, and a failure should be fixed before merging.

### Troubleshooting

- **"E2E aborted: ... doesn't look like a test database"**: the database name
  in `.env.test` doesn't end in `_test`. Fix `MONGODB_URL`.
- **"port already in use"**: something else is running on 3100 or 5174. Stop
  it and re-run.
- **"Executable doesn't exist"**: you haven't downloaded the browser yet. Run
  `npx playwright install chromium`.