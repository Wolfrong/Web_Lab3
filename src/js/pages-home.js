import { ItemService } from "./services/ItemService.js";
import { ListView } from "./views/ListView.js";
import { categoryForJob } from "./services/jobCategories.js";

const service = new ItemService();
const container = document.querySelector(".latest-jobs__list");
const status = document.querySelector("#home-jobs-status");

const retry = document.createElement("button");
retry.type = "button";
retry.className = "latest-jobs__retry";
retry.textContent = "Retry loading";
retry.hidden = true;
status.after(retry);
retry.addEventListener("click", () => init(true));

async function init(force = false) {
  retry.hidden = true;
  status.textContent = "Loading jobs...";
  try {
    const jobs = await service.list(force);
    new ListView(container, service).render([...jobs].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 9), "home");
    const counts = new Map();
    for (const job of jobs) {
      const category = categoryForJob(job);
      counts.set(category, (counts.get(category) || 0) + 1);
    }
    for (const link of document.querySelectorAll('.categories__item a[href*="categories="]')) {
      const category = new URL(link.href).searchParams.get("categories");
      const count = counts.get(category) || 0;
      const counter = link.parentElement.querySelector("span");
      if (counter) counter.textContent = `${count} Open ${count === 1 ? "position" : "positions"}`;
    }
    status.textContent = "";
    retry.hidden = true;
  } catch {
    status.textContent = "Unable to load jobs. Check the local API.";
    retry.hidden = false;
  }
}
init();
