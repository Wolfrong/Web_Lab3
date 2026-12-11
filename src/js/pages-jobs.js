import { ItemService } from "./services/ItemService.js";
import { categoryForJob } from "./services/jobCategories.js";
import { ListView } from "./views/ListView.js";
import { Paginator } from "./views/Paginator.js";
import { HashRouter, routeHref } from "./router/HashRouter.js";

const service = new ItemService();
const filtersForm = document.querySelector("#job-filters-form");
const results = document.querySelector(".job-results__list");
const pagination = document.querySelector(".pagination");
const chips = document.querySelector(".job-results__chips");
const searchInput = document.querySelector("#jobs-search");
const sortSelect = document.querySelector("#jobs-sort");
const status = document.querySelector("#jobs-status");
const paginator = new Paginator(4);
let jobs = [];
let loadState = "loading";
let requestId = 0;
let state = { search: "", sort: "newest", page: 1, categories: [], workTypes: [], levels: [] };

const filterGroups = [["categories", "category"], ["workTypes", "workType"], ["levels", "level"]];
const legacyCategories = { frontend: "programming", backend: "programming", devops: "programming", "data-ai": "data-science" };
let routePage = "list";
let searchTimer;

function readUrl() {
  const params = new URLSearchParams(location.search);
  const sort = params.get("sort");
  const page = Number(params.get("page"));
  state.search = (params.get("search") || "").slice(0, 100);
  state.sort = ["newest", "salary-high", "salary-low", "title"].includes(sort) ? sort : "newest";
  state.page = Number.isSafeInteger(page) && page > 0 ? page : 1;
  for (const [key, name] of filterGroups) {
    const inputs = [...filtersForm.querySelectorAll(`input[name="${name}"]`)];
    const values = (params.get(key) || "").split(",").map((value) => key === "categories" ? legacyCategories[value] || value : value);
    state[key] = inputs.map((input) => input.value).filter((value) => values.includes(value));
    inputs.forEach((input) => { input.checked = state[key].includes(input.value); });
  }
  if (searchInput) { searchInput.value = state.search; }
  sortSelect.value = state.sort;
}

const setStatus = (value, isError = false) => {
  status.textContent = value;
  status.classList.toggle("job-results__status--error", isError);
  status.classList.toggle("job-results__status--loading", loadState === "loading" && !isError);
  status.classList.toggle("job-results__status--empty", !isError && value.startsWith("No matching"));
};

const stateSearch = () => {
  const params = new URLSearchParams();
  if (state.search) { params.set("search", state.search); }
  if (state.sort !== "newest") { params.set("sort", state.sort); }
  if (state.page > 1) { params.set("page", String(state.page)); }
  for (const [key] of filterGroups) {
    if (state[key].length) { params.set(key, state[key].join(",")); }
  }
  return params.toString();
};
const commitState = () => {
  // Do not discard a search that is still waiting for the debounce timer.
  if (searchInput && state.search !== searchInput.value) {
    state.search = searchInput.value;
    state.page = 1;
  }
  router.update(routeHref("list", { search: stateSearch() }));
};

const getFiltered = () => jobs.filter((job) => {
  const q = state.search.trim().toLowerCase();
  return (!q || [job.title, job.company, job.location, ...(job.stack || [])].join(" ").toLowerCase().includes(q)) &&
    (!state.categories.length || state.categories.includes(categoryForJob(job))) &&
    (!state.workTypes.length || state.workTypes.includes(job.workType)) &&
    (!state.levels.length || state.levels.includes(job.level));
}).sort((a, b) => {
  if (state.sort === "salary-high" || state.sort === "salary-low") {
    const salary = (item) => Number(String(item.salary).replace(/[^\d–-]/g, "").split(/[–-]/)[0]) || 0;
    return state.sort === "salary-high" ? salary(b) - salary(a) : salary(a) - salary(b);
  }
  if (state.sort === "title") {return a.title.localeCompare(b.title);}
  return new Date(b.date) - new Date(a.date);
});

const renderChips = () => {
  chips.replaceChildren();
  for (const input of filtersForm.querySelectorAll('input[type="checkbox"]:checked')) {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "job-results__chip";
    chip.textContent = `${input.parentElement.textContent.trim()} ×`;
    chip.addEventListener("click", () => {
      input.checked = false;
      readFilters();
    });
    chips.append(chip);
  }
};

const view = new ListView(results, service, (page, id) => routeHref(page, { id, search: stateSearch() }));
const renderList = () => {
  if (routePage !== "list") { return; }
  if (loadState !== "ready") {
    renderChips();
    return;
  }
  const filtered = getFiltered();
  const page = paginator.slice(filtered, state.page);
  state.page = page.current;
  // Normalize out-of-range pages without creating extra history entries.
  const canonical = routeHref("list", { search: stateSearch() });
  if (new URL(canonical, location.href).href !== location.href) {
    router.update(canonical, true);
    return;
  }
  view.render(page.entries);
  pagination.hidden = filtered.length === 0;
  paginator.render(pagination, page.current, page.pages, (value) => {
    state.page = value;
    commitState();
  });
  setStatus(filtered.length ? `${filtered.length} jobs found` : "No matching jobs. Try changing your filters.");
  renderChips();
};

const readFilters = () => {
  for (const [key, name] of filterGroups) {
    state[key] = [...filtersForm.querySelectorAll(`input[name="${name}"]:checked`)].map((input) => input.value);
  }
  state.page = 1;
  commitState();
  document.querySelector(".job-filters")?.classList.remove("job-filters--open");
  document.querySelector(".job-filters__toggle")?.setAttribute("aria-expanded", "false");
};

const router = new HashRouter(({ page, id }) => {
  clearTimeout(searchTimer);
  routePage = page;
  if (page === "item") {
    // The direct catalog item route is an alias, not an extra history entry.
    window.location.replace(routeHref("item", { id, search: location.search }));
  } else if (page === "list") {
    readUrl();
    if (!location.hash) {
      router.update(routeHref("list", { search: location.search }), true);
      return;
    }
    if (loadState === "ready") {
      retry.hidden = true;
      renderList();
    } else if (loadState === "error") {
      retry.hidden = false;
      setStatus("Unable to load vacancies from the API. Check the local API and retry.", true);
      renderChips();
    } else {
      setStatus("Loading jobs...");
      renderChips();
    }
  } else {
    results.replaceChildren();
    pagination.hidden = true;
    retry.hidden = true;
    setStatus("Unknown route. Return to the jobs list.", true);
    const link = document.createElement("a");
    link.href = routeHref("list", { search: location.search });
    link.textContent = " Jobs list";
    status.append(link);
  }
});

filtersForm.addEventListener("submit", (event) => {
  event.preventDefault();
  readFilters();
});
filtersForm.addEventListener("reset", () => {
  queueMicrotask(readFilters);
});
searchInput?.addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    state.search = searchInput.value;
    state.page = 1;
    commitState();
  }, 200);
});
sortSelect.addEventListener("change", () => {
  state.sort = sortSelect.value;
  state.page = 1;
  commitState();
});
const toggle = document.querySelector(".job-filters__toggle");
toggle?.addEventListener("click", () => {
  const open = document.querySelector(".job-filters").classList.toggle("job-filters--open");
  toggle.setAttribute("aria-expanded", String(open));
});

const retry = document.createElement("button");
retry.type = "button";
retry.className = "job-results__retry";
retry.textContent = "Retry loading";
retry.hidden = true;
status.after(retry);
retry.addEventListener("click", () => init(true));

async function init(force = false) {
  const request = ++requestId;
  loadState = "loading";
  retry.hidden = true;
  results.replaceChildren();
  pagination.hidden = true;
  if (routePage === "list") { setStatus("Loading jobs..."); }
  try {
    const loaded = await service.list(force);
    if (request !== requestId) { return; }
    jobs = loaded;
    loadState = "ready";
    retry.hidden = true;
    if (routePage === "list") { renderList(); }
  } catch {
    if (request !== requestId) { return; }
    loadState = "error";
    results.replaceChildren();
    pagination.hidden = true;
    if (routePage === "list") {
      retry.hidden = false;
      setStatus("Unable to load vacancies from the API. Check the local API and retry.", true);
      renderChips();
    }
  }
}
router.resolve();
if (routePage !== "item") { init(); }
window.addEventListener("pageshow", (event) => {
  if (event.persisted && routePage === "list") { init(true); }
});
