const jobsList = document.getElementById("jobs");
const savedList = document.getElementById("saved-jobs");
const search = document.getElementById("search");
const notice = document.getElementById("notice");
const allTab = document.getElementById("all-tab");
const savedTab = document.getElementById("saved-tab");
const allSection = document.getElementById("all-section");
const savedSection = document.getElementById("saved-section");

let currentView = "all";

async function api(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { "content-type": "application/json", ...options.headers }
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Request failed");
  return data;
}

function makeJobCard(job, saved = false) {
  const card = document.createElement("article");
  card.className = "job";

  const head = document.createElement("div");
  head.className = "job-head";
  const titleBlock = document.createElement("div");
  const title = document.createElement("h3");
  title.textContent = job.title;
  const company = document.createElement("div");
  company.className = "company";
  company.textContent = job.company;
  titleBlock.append(title, company);
  const tag = document.createElement("span");
  tag.className = "tag";
  tag.textContent = "Internship";
  head.append(titleBlock, tag);

  const meta = document.createElement("div");
  meta.className = "meta";
  const location = document.createElement("span");
  location.textContent = `⌖ ${job.location}`;
  const stipend = document.createElement("span");
  stipend.className = "stipend";
  stipend.textContent = `₹${Number(job.stipend).toLocaleString("en-IN")} / month`;
  meta.append(location, stipend);

  const actions = document.createElement("div");
  actions.className = "job-actions";
  const button = document.createElement("button");
  button.type = "button";
  button.className = saved ? "remove-btn" : "save-btn";
  button.textContent = saved ? "Remove" : "＋ Save job";
  button.addEventListener("click", async () => {
    button.disabled = true;
    try {
      if (saved) {
        await api(`/api/saved/${encodeURIComponent(job.id)}`, { method: "DELETE" });
        notice.textContent = `${job.title} removed from saved jobs.`;
      } else {
        await api("/api/saved", {
          method: "POST",
          body: JSON.stringify({ jobId: job.id })
        });
        notice.textContent = `${job.title} added to saved jobs.`;
      }
      await refresh();
    } catch (error) {
      notice.textContent = error.message;
      button.disabled = false;
    }
  });
  actions.append(button);
  card.append(head, meta, actions);
  return card;
}

function showEmpty(container, title, detail) {
  const empty = document.createElement("div");
  empty.className = "empty";
  const strong = document.createElement("strong");
  strong.textContent = title;
  const text = document.createElement("span");
  text.textContent = detail;
  empty.append(strong, text);
  container.append(empty);
}

async function loadJobs(query = "") {
  const jobs = await api(`/api/jobs?q=${encodeURIComponent(query)}`);
  jobsList.replaceChildren();
  if (!jobs.length) showEmpty(jobsList, "No jobs found", "Try another title, company or location.");
  for (const job of jobs) jobsList.append(makeJobCard(job, false));
  document.getElementById("total-count").textContent = `${jobs.length} ${jobs.length === 1 ? "opportunity" : "opportunities"}`;
}

async function loadSaved() {
  const jobs = await api("/api/saved");
  savedList.replaceChildren();
  document.getElementById("saved-tab-count").textContent = jobs.length;
  document.getElementById("saved-count").textContent = `${jobs.length} saved`;
  if (!jobs.length) showEmpty(savedList, "No saved jobs yet", "Save a job from the All jobs list and it will appear here.");
  for (const job of jobs) savedList.append(makeJobCard(job, true));
}

async function refresh() {
  await Promise.all([loadJobs(search.value), loadSaved()]);
}

function setView(view) {
  currentView = view;
  const isSaved = view === "saved";
  allSection.hidden = isSaved;
  savedSection.hidden = !isSaved;
  allTab.classList.toggle("active", !isSaved);
  savedTab.classList.toggle("active", isSaved);
  if (isSaved) loadSaved().catch((error) => { notice.textContent = error.message; });
}

search.addEventListener("input", () => {
  if (currentView === "all") loadJobs(search.value).catch((error) => { notice.textContent = error.message; });
});
allTab.addEventListener("click", () => setView("all"));
savedTab.addEventListener("click", () => setView("saved"));

refresh().catch((error) => {
  notice.textContent = `Could not load the job board: ${error.message}`;
});
