// Job board with persistent saved jobs. Run with `npm start`.
import { createServer } from "node:http";
import { readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { loadJobs, searchJobs, findJob } from "./lib/jobs.js";

const PORT = Number(process.env.PORT ?? 3000);
const SAVED_FILE = new URL("./saved.json", import.meta.url);

function sendJson(res, status, body) {
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store"
  });
  res.end(JSON.stringify(body));
}

async function readSavedIds() {
  try {
    const parsed = JSON.parse(await readFile(SAVED_FILE, "utf8"));
    return Array.isArray(parsed) ? [...new Set(parsed.filter((id) => typeof id === "string"))] : [];
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
}

async function writeSavedIds(ids) {
  await writeFile(SAVED_FILE, `${JSON.stringify(ids, null, 2)}\n`, "utf8");
}

async function readJsonBody(req) {
  let raw = "";
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 10_000) throw new Error("Request body too large");
  }
  return JSON.parse(raw);
}

export function createApp() {
  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? "/", "http://localhost");

      if (req.method === "GET" && url.pathname === "/api/jobs") {
        const jobs = await loadJobs();
        return sendJson(res, 200, searchJobs(jobs, url.searchParams.get("q")));
      }

      if (req.method === "GET" && url.pathname === "/api/saved") {
        const jobs = await loadJobs();
        const ids = await readSavedIds();
        const savedJobs = ids.map((id) => findJob(jobs, id)).filter(Boolean);
        return sendJson(res, 200, savedJobs);
      }

      if (req.method === "POST" && url.pathname === "/api/saved") {
        let body;
        try {
          body = await readJsonBody(req);
        } catch {
          return sendJson(res, 400, { error: "Request body must be valid JSON" });
        }

        if (!body || typeof body.jobId !== "string" || !body.jobId.trim()) {
          return sendJson(res, 400, { error: "jobId must be a non-empty string" });
        }

        const jobs = await loadJobs();
        if (!findJob(jobs, body.jobId)) {
          return sendJson(res, 404, { error: `Unknown job id: ${body.jobId}` });
        }

        const ids = await readSavedIds();
        if (!ids.includes(body.jobId)) {
          ids.push(body.jobId);
          await writeSavedIds(ids);
        }
        return sendJson(res, 200, { message: "Job saved", jobId: body.jobId });
      }

      if (req.method === "DELETE" && url.pathname.startsWith("/api/saved/")) {
        const encodedId = url.pathname.slice("/api/saved/".length);
        let jobId;
        try {
          jobId = decodeURIComponent(encodedId);
        } catch {
          return sendJson(res, 400, { error: "Invalid job id" });
        }
        if (!jobId) return sendJson(res, 400, { error: "Job id is required" });

        const ids = await readSavedIds();
        await writeSavedIds(ids.filter((id) => id !== jobId));
        return sendJson(res, 200, { message: "Job removed", jobId });
      }

      if (req.method === "GET" && (url.pathname === "/" || url.pathname === "/app.js")) {
        const file = url.pathname === "/" ? "index.html" : "app.js";
        const type = file.endsWith(".html") ? "text/html" : "text/javascript";
        const content = await readFile(new URL(`./public/${file}`, import.meta.url));
        res.writeHead(200, { "content-type": `${type}; charset=utf-8` });
        return res.end(content);
      }

      return sendJson(res, 404, { error: "Not found" });
    } catch (error) {
      console.error(error);
      return sendJson(res, 500, { error: "Something went wrong" });
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  createApp().listen(PORT, () => console.log(`Job board on http://localhost:${PORT}`));
}
