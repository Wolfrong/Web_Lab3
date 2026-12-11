import { ItemService } from "./services/ItemService.js";
import { HashRouter, parseRoute, routeHref } from "./router/HashRouter.js";

const service = new ItemService();
const getId = () => {
  const route = parseRoute(location.hash);
  return route.page === "item" ? route.id : null;
};
let currentRequest = 0;
const status = document.querySelector("#job-details-status");
const feedback = document.querySelector("#job-details-feedback");
const retry = document.querySelector("#job-details-retry");
const saveStatus = document.querySelector(".job-detail__save-status");
const content = document.querySelectorAll(".job-detail__header, .job-details__layout, .job-details__bottom-apply");
const breadcrumb = document.querySelector('.breadcrumbs__item[aria-current="page"]');
const showContent = (visible) => {
  content.forEach((element) => { element.hidden = !visible; });
  feedback.hidden = visible;
};
retry.addEventListener("click", () => init(true));

async function init(force = false) {
  retry.hidden = true;
  showContent(false);
  status.classList.remove("job-details__status--error");
  saveStatus.textContent = "";
  document.title = "Job Board | Job Details";
  breadcrumb.textContent = "Job details";
  for (const link of document.querySelectorAll('main a[href^="./jobs.html"]')) {
    link.href = routeHref("list", { search: location.search });
  }
  const request = ++currentRequest;
  status.textContent = "Loading job details...";
  try {
    const id = getId();
    if (id === null) {
      status.textContent = "Select a job from the catalog to see its details.";
      return;
    }
    const job = await service.find(id, force);
    if (request !== currentRequest) {return;}
    document.querySelector("#job-detail-title").textContent = job.title;
    document.title = `${job.title} | Job Board`;
    if (breadcrumb) {
      breadcrumb.textContent = job.title;
      breadcrumb.removeAttribute("data-i18n");
    }
    document.querySelector(".job-detail__company").textContent = job.company;
    const posted = document.querySelector(".job-detail__posted");
    if (posted) {
      const days = Math.max(0, Math.floor((Date.now() - new Date(`${job.date}T00:00:00Z`).getTime()) / 86400000));
      posted.textContent = Number.isFinite(days) ? `Posted ${days} ${days === 1 ? "day" : "days"} ago` : "Recently posted";
    }
    document.querySelector(".job-detail__meta").replaceChildren(...[job.location, job.employmentType, job.level ? job.level.charAt(0).toUpperCase() + job.level.slice(1) : "Not specified"].map((v) => {
      const li = document.createElement("li");
      li.textContent = v;
      return li;
    }));
    document.querySelector(".job-detail__skills").replaceChildren(...(job.stack || []).map((v) => {
      const li = document.createElement("li");
      li.textContent = v;
      return li;
    }));
    const sections = document.querySelectorAll(".job-detail__section");
    const [aboutSection, responsibilitiesSection, requirementsSection, niceToHaveSection, benefitsSection] = sections;
    const about = aboutSection.querySelector("p");
    about.textContent = job.description || "No description is available for this position.";
    about.removeAttribute("data-i18n");

    const showList = (section, values) => {
      const list = section.querySelector("ul");
      const entries = Array.isArray(values) ? values.filter(Boolean) : [];
      section.hidden = entries.length === 0;
      list.replaceChildren(...entries.map((entry) => {
        const item = document.createElement("li");
        item.textContent = entry;
        return item;
      }));
    };
    showList(responsibilitiesSection, job.responsibilities);
    showList(requirementsSection, job.requirements);
    showList(niceToHaveSection, job.niceToHave);
    showList(benefitsSection, job.benefits);
    document.querySelector(".job-detail__skills").hidden = !(job.stack || []).length;
    document.querySelector(".job-overview__salary").textContent = job.salary;
    const overview = document.querySelector(".job-overview__details");
    const entries = [
      ["Location", job.location],
      ["Type", job.employmentType],
      ["Level", job.level ? job.level.charAt(0).toUpperCase() + job.level.slice(1) : "Not specified"],
      ["Applicants", Number.isFinite(job.applicants) ? String(job.applicants) : "Not available"]
    ];
    overview.replaceChildren(...entries.flatMap(([label, value]) => {
      const term = document.createElement("dt");
      const description = document.createElement("dd");
      term.textContent = label;
      description.textContent = value;
      return [term, description];
    }));
    document.querySelectorAll(".job-overview__like, .job-overview__saved-count").forEach((element) => element.remove());
    const savedCount = document.createElement("span");
    savedCount.className = "job-overview__saved-count";
    savedCount.setAttribute("aria-live", "polite");
    const syncSavedCount = (count = Number(job.savedCount || 0)) => {
      savedCount.textContent = `Saved: ${Math.max(0, count)}`;
    };
    syncSavedCount();
    document.querySelector(".job-overview__title")?.after(savedCount);
    for (const link of document.querySelectorAll('a[href^="./apply.html"]')) {link.href = routeHref("apply", { id, search: location.search });}
    for (const button of document.querySelectorAll(".job-detail__save, .job-overview__save")) {
      const replacement = button.cloneNode(true);
      button.replaceWith(replacement);
      replacement.setAttribute("aria-pressed", String(Boolean(job.saved)));
      replacement.addEventListener("click", async () => {
        if (replacement.disabled) {return;}
        const controls = [...document.querySelectorAll(".job-detail__save, .job-overview__save")];
        controls.forEach((control) => { control.disabled = true; });
        saveStatus.textContent = "";
        const oldSaved = Boolean(job.saved);
        job.saved = !oldSaved;
        syncSavedCount(Number(job.savedCount || 0) + (job.saved ? 1 : -1));
        controls.forEach((control) => control.setAttribute("aria-pressed", String(job.saved)));
        try {
          Object.assign(job, await service.setSaved(job, job.saved));
          syncSavedCount();
        } catch {
          job.saved = oldSaved;
          syncSavedCount();
          controls.forEach((control) => control.setAttribute("aria-pressed", String(oldSaved)));
          if (request === currentRequest) { saveStatus.textContent = "Unable to save. Please try again."; }
        } finally {
          controls.forEach((control) => { control.disabled = false; });
        }
      });
    }
    status.textContent = "";
    showContent(true);
  } catch {
    if (request === currentRequest) {
      status.textContent = "Unable to load this job. Check the local API or return to the jobs catalog.";
      status.classList.add("job-details__status--error");
      retry.hidden = false;
    }
  }
}
const router = new HashRouter(() => init());
router.resolve();
window.addEventListener("pageshow", (event) => {
  if (event.persisted) { init(true); }
});
