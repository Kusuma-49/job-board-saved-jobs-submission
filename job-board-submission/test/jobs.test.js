import { test } from "node:test";
import assert from "node:assert/strict";
import { findJob, loadJobs, searchJobs } from "../lib/jobs.js";
import { createApp } from "../server.js";

test("loads the jobs file", async () => {
  const jobs = await loadJobs();
  assert.ok(jobs.length >= 8);
  assert.ok(jobs.every((job) => job.id && job.title));
});

test("search matches title, company and place, ignoring case", async () => {
  const jobs = await loadJobs();
  assert.equal(searchJobs(jobs, "intern").length, jobs.length);
  assert.deepEqual(searchJobs(jobs, "REMOTE").map((job) => job.id), ["j1", "j3", "j6", "j8"]);
  assert.deepEqual(searchJobs(jobs, "kosha").map((job) => job.id), ["j4"]);
  assert.equal(searchJobs(jobs, "").length, jobs.length);
});

test("findJob returns null for an unknown id", async () => {
  const jobs = await loadJobs();
  assert.equal(findJob(jobs, "j2").company, "Kite Learning");
  assert.equal(findJob(jobs, "nope"), null);
});

test("saved jobs API saves once, lists, removes, and rejects unknown ids", async (t) => {
  const app = createApp();
  await new Promise((resolve) => app.listen(0, "127.0.0.1", resolve));
  const address = app.address();
  const base = `http://127.0.0.1:${address.port}`;
  t.after(async () => {
    await new Promise((resolve, reject) => app.close((error) => error ? reject(error) : resolve()));
    const { writeFile } = await import("node:fs/promises");
    await writeFile(new URL("../saved.json", import.meta.url), "[]\n");
  });

  let response = await fetch(`${base}/api/saved`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), []);

  response = await fetch(`${base}/api/saved`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ jobId: "j1" })
  });
  assert.equal(response.status, 200);

  await fetch(`${base}/api/saved`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ jobId: "j1" })
  });
  response = await fetch(`${base}/api/saved`);
  assert.deepEqual((await response.json()).map((job) => job.id), ["j1"]);

  response = await fetch(`${base}/api/saved`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ jobId: "missing" })
  });
  assert.equal(response.status, 404);
  assert.match((await response.json()).error, /Unknown job id/);

  response = await fetch(`${base}/api/saved/j1`, { method: "DELETE" });
  assert.equal(response.status, 200);
  response = await fetch(`${base}/api/saved`);
  assert.deepEqual(await response.json(), []);
});

test("saved API reports invalid request bodies", async (t) => {
  const app = createApp();
  await new Promise((resolve) => app.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${app.address().port}`;
  t.after(() => new Promise((resolve, reject) => app.close((error) => error ? reject(error) : resolve())));
  const response = await fetch(`${base}/api/saved`, {
    method: "POST", headers: { "content-type": "application/json" }, body: "{}"
  });
  assert.equal(response.status, 400);
});
