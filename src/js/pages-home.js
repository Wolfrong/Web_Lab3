import { ItemService } from "./services/ItemService.js";
import { ListView } from "./views/ListView.js";
import { categoryForJob } from "./services/jobCategories.js";

const service = new ItemService();
const container = document.querySelector(".latest-jobs__list");
const status = document.querySelector("#home-jobs-status");
const startups = document.querySelector(".startups");
const startupsList = startups.querySelector(".startups__list");
const startupsStatus = startups.querySelector(".startups__status");
const startupsRetry = startups.querySelector(".startups__retry");
const startupsToggles = [...startups.querySelectorAll(".startups__toggle")];
let hiringCompanies = [];
let expanded = false;

const positionLabel = (count) => `${count} Open ${count === 1 ? "position" : "positions"}`;

const retry = document.createElement("button");
retry.type = "button";
retry.className = "latest-jobs__retry";
retry.textContent = "Retry loading";
retry.hidden = true;
status.after(retry);

function renderCategories(jobs) {
  const counts = new Map();
  for (const job of jobs) {
    const category = categoryForJob(job);
    counts.set(category, (counts.get(category) || 0) + 1);
  }
  for (const link of document.querySelectorAll('.categories__item a[href*="categories="]')) {
    const category = new URL(link.href).searchParams.get("categories");
    const counter = link.parentElement.querySelector("span");
    if (counter) {
      counter.textContent = positionLabel(counts.get(category) || 0);
    }
  }
}

function createCompanyCard(company) {
  const item = document.createElement("li");
  item.className = "startups__item";
  const article = document.createElement("article");
  const logo = document.createElement("span");
  logo.className = "startups__logo";
  logo.setAttribute("aria-hidden", "true");
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.classList.add("ui-icon");
  const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
  use.setAttribute("href", "./images/icons.svg#company-globe");
  svg.append(use);
  logo.append(svg);
  const heading = document.createElement("h3");
  const link = document.createElement("a");
  link.href = `./jobs.html?${new URLSearchParams({ search: company.name })}`;
  link.textContent = company.name;
  heading.append(link);
  const count = document.createElement("p");
  count.textContent = positionLabel(company.openPositions);
  article.append(logo, heading, count);
  item.append(article);
  return item;
}

function renderCompanies() {
  const visible = expanded ? hiringCompanies : hiringCompanies.slice(0, 5);
  startupsList.replaceChildren(...visible.map(createCompanyCard));
  startups.classList.toggle("startups--expanded", expanded);
  for (const toggle of startupsToggles) {
    toggle.disabled = hiringCompanies.length <= (toggle.classList.contains("section-heading__link-mobile") ? 4 : 5);
    toggle.setAttribute("aria-expanded", String(expanded));
    toggle.querySelector("span").textContent = expanded ? "Show Less" : "View All";
  }
}

for (const toggle of startupsToggles) {
  toggle.addEventListener("click", () => {
    expanded = !expanded;
    renderCompanies();
  });
}

async function loadCompanies(jobsPromise, force = false) {
  startupsRetry.hidden = true;
  startupsStatus.textContent = "Loading companies...";
  for (const toggle of startupsToggles) {
    toggle.disabled = true;
  }
  try {
    const [jobs, companies] = await Promise.all([jobsPromise, service.companies(force)]);
    const counts = new Map();
    for (const job of jobs) {
      const id = String(job.companyId);
      counts.set(id, (counts.get(id) || 0) + 1);
    }
    hiringCompanies = companies.map((company) => ({
      ...company,
      openPositions: counts.get(String(company.id)) || 0
    })).filter((company) => company.openPositions > 0)
      .sort((a, b) => b.openPositions - a.openPositions || a.name.localeCompare(b.name));
    renderCompanies();
    startupsStatus.textContent = hiringCompanies.length ? "" : "No companies are hiring right now.";
  } catch {
    hiringCompanies = [];
    expanded = false;
    renderCompanies();
    startupsStatus.textContent = "Unable to load companies. Check the local API.";
    startupsRetry.hidden = false;
  }
}

async function loadJobs(jobsPromise) {
  retry.hidden = true;
  status.textContent = "Loading jobs...";
  try {
    const jobs = await jobsPromise;
    new ListView(container, service).render([...jobs].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 9), "home");
    renderCategories(jobs);
    status.textContent = jobs.length ? "" : "No jobs available.";
  } catch {
    container.replaceChildren();
    for (const counter of document.querySelectorAll(".categories__item span")) {
      counter.textContent = "Unavailable";
    }
    status.textContent = "Unable to load jobs. Check the local API.";
    retry.hidden = false;
  }
}

function init(force = false) {
  const jobsPromise = service.list(force);
  return Promise.all([loadJobs(jobsPromise), loadCompanies(jobsPromise, force)]);
}

retry.addEventListener("click", () => init(true));
startupsRetry.addEventListener("click", () => init(true));
init();
