# Launchpad — Saved Jobs Job Board

A small, responsive internship job board with a persistent Saved Jobs feature. The sample job data is fictional.

## What I built

- A Save button on every job card.
- A Saved Jobs view on the same page.
- A Remove button for saved jobs.
- `POST /api/saved`, `GET /api/saved`, and `DELETE /api/saved/:jobId` endpoints.
- Saved job IDs are stored in `saved.json`, so they remain saved after a page reload or server restart.
- Duplicate saves are ignored. Unknown job IDs return a clear 404 error, and invalid request bodies return a 400 error.
- Automated tests cover the starter functionality and the saved-jobs API.

## How to run

Requires Node.js 20 or newer. No packages need to be installed.

```bash
npm start
```

Open http://localhost:3000.

## How to run the tests

```bash
npm test
```

The tests use Node's built-in test runner.

## One implementation decision

I store saved job IDs in a JSON file rather than adding a database. This keeps the feature small and matches the brief's requirement that a server-side JSON file is sufficient. The API returns full job objects by looking up those IDs in the existing jobs data.

## What I would do next

I would add stronger handling for simultaneous save requests, improve accessibility feedback for screen readers, and add browser-level end-to-end tests for the complete save/remove flow.

## Tool-use disclosure

AI assistance (ChatGPT) was used to help draft and review parts of the implementation, UI styling, tests, and README. I reviewed the result and ran the automated tests; I would make sure I can explain the code and the decisions in a review.
