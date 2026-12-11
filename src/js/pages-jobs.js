import { ItemService } from "./services/ItemService.js";
import { categoryForJob } from "./services/jobCategories.js";
import { ListView } from "./views/ListView.js";
import { Paginator } from "./views/Paginator.js";
import { HashRouter } from "./router/HashRouter.js";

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
let state = { search: "", sort: "newest", page: 1, categories: [], workTypes: [], levels: [] };

const urlState = new URLSearchParams(window.location.search);
state.search = urlState.get("search") || "";
state.sort = ["newest", "salary-high", "salary-low", "title"].includes(urlState.get("sort")) ? urlState.get("sort") : "newest";
state.page = Number(urlState.get("page")) || 1;
for (const key of ["categories", "workTypes", "levels"]) state[key] = (urlState.get(key) || "").split(",").filter(Boolean);
const legacyCategories = { frontend: "programming", backend: "programming", devops: "programming", "data-ai": "data-science" };
state.categories = [...new Set(state.categories.map((value) => legacyCategories[value] || value))];
if (searchInput) searchInput.value = state.search;
sortSelect.value = state.sort;
for (const input of filtersForm.querySelectorAll('input[type="checkbox"]')) {
  const key = input.name === "category" ? "categories" : input.name === "workType" ? "workTypes" : "levels";
  input.checked = state[key].includes(input.value);
}

const setStatus = (value, isError = false) => {
  status.textContent = value;
  status.classList.toggle("job-results__status--error", isError);
  status.classList.toggle("job-results__status--empty", !isError && value.startsWith("No matching"));
};

const writeUrl = () => {
  const params = new URLSearchParams();
  if (state.search) params.set("search", state.search);
  if (state.sort !== "newest") params.set("sort", state.sort);
  if (state.page > 1) params.set("page", String(state.page));
  for (const key of ["categories", "workTypes", "levels"]) if (state[key].length) params.set(key, state[key].join(","));
  const suffix = params.toString();
  history.replaceState(null, "", `${location.pathname}${suffix ? `?${suffix}` : ""}${location.hash}`);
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
  if (state.sort === "title") return a.title.localeCompare(b.title);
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

const view = new ListView(results, service, (id) => {
  router.navigate(`#/item/${id}`);
});
const renderList = () => {
  const filtered = getFiltered();
  const page = paginator.slice(filtered, state.page);
  state.page = page.current;
  view.render(page.entries);
  pagination.hidden = filtered.length === 0;
  paginator.render(pagination, page.current, page.pages, (value) => {
    state.page = value;
    renderList();
    writeUrl();
  });
  setStatus(filtered.length ? `${filtered.length} jobs found` : "No matching jobs. Try changing your filters.");
  renderChips();
  writeUrl();
};

const readFilters = () => {
  for (const [key, name] of [["categories", "category"], ["workTypes", "workType"], ["levels", "level"]]) {
    state[key] = [...filtersForm.querySelectorAll(`input[name="${name}"]:checked`)].map((input) => input.value);
  }
  state.page = 1;
  renderList();
  document.querySelector(".job-filters")?.classList.remove("job-filters--open");
  document.querySelector(".job-filters__toggle")?.setAttribute("aria-expanded", "false");
};

const router = new HashRouter(({ page, id }) => {
  if (page === "item") {
    window.location.assign(`./job-details.html#/item/${id}`);
  } else if (page === "list") {
    renderList();
  } else {
    results.replaceChildren();
    pagination.hidden = true;
    setStatus("Unknown route. Return to the jobs list.", true);
  }
});

filtersForm.addEventListener("submit", (event) => {
  event.preventDefault();
  readFilters();
});
filtersForm.addEventListener("reset", () => {
  queueMicrotask(readFilters);
});
document.querySelector(".job-filters__clear")?.addEventListener("click", () => filtersForm.reset());
let searchTimer;
searchInput?.addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    state.search = searchInput.value;
    state.page = 1;
    renderList();
  }, 200);
});
sortSelect.addEventListener("change", () => {
  state.sort = sortSelect.value;
  state.page = 1;
  renderList();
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
  retry.hidden = true;
  setStatus("Loading jobs...");
  try {
    jobs = await service.list(force);
    retry.hidden = true;
    router.resolve();
  } catch {
    results.replaceChildren();
    pagination.hidden = true;
    retry.hidden = false;
    setStatus("Unable to load vacancies from the API. Start the project with npm run dev:vite (Vite and json-server must both be running), then refresh the page.", true);
  }
}
init();
