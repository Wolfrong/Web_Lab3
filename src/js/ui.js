const filtersToggle = document.querySelector(".job-filters__toggle");
const filtersPanel = document.querySelector(".job-filters");
const filtersForm = document.querySelector("#job-filters-form");
const filtersChips = document.querySelector(".job-results__chips");
const jobCards = [...document.querySelectorAll(".job-results .job-card")];

if (filtersToggle && filtersPanel) {
  filtersToggle.addEventListener("click", () => {
    const open = filtersPanel.classList.toggle("job-filters--open");
    filtersToggle.setAttribute("aria-expanded", String(open));
  });
}

if (filtersForm && filtersChips) {
  const categoryForTitle = (title) => {
    const value = title.toLowerCase();
    if (value.includes("frontend")) { return "frontend"; }
    if (value.includes("backend")) { return "backend"; }
    if (value.includes("designer")) { return "design"; }
    if (value.includes("devops")) { return "devops"; }
    if (value.includes("data") || value.includes("ai ")) { return "data-ai"; }
    return "";
  };

  const applyFilters = () => {
    const values = (name) => [...filtersForm.querySelectorAll(`input[name="${name}"]:checked`)].map((input) => input.value);
    const categories = values("category");
    const workTypes = values("workType");
    const levels = values("level");

    for (const card of jobCards) {
      const title = card.querySelector(".job-card__title")?.textContent.trim() ?? "";
      const companyLine = card.querySelector(".job-card__company")?.textContent.toLowerCase() ?? "";
      const category = categoryForTitle(title);
      const matchesCategory = !categories.length || categories.includes(category);
      const matchesWork = !workTypes.length || workTypes.some((type) => companyLine.includes(type));
      const matchesLevel = !levels.length || levels.some((level) => companyLine.includes(level));
      card.hidden = !(matchesCategory && matchesWork && matchesLevel);
    }

    filtersChips.replaceChildren();
    for (const input of filtersForm.querySelectorAll('input[type="checkbox"]:checked')) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "job-results__chip";
      chip.textContent = `${input.nextElementSibling?.textContent?.trim() ?? input.value} ×`;
      chip.setAttribute("aria-label", `Remove ${input.value} filter`);
      chip.addEventListener("click", () => {
        input.checked = false;
        applyFilters();
      });
      filtersChips.append(chip);
    }
    filtersPanel?.classList.remove("job-filters--open");
    filtersToggle?.setAttribute("aria-expanded", "false");
  };

  filtersForm.addEventListener("submit", (event) => {
    event.preventDefault();
    applyFilters();
  });

  filtersForm.addEventListener("reset", (event) => {
    event.preventDefault();
    filtersForm.querySelectorAll('input[type="checkbox"]').forEach((input) => {
      input.checked = false;
    });
    applyFilters();
  });

  document.querySelector(".job-filters__clear")?.addEventListener("click", (event) => {
    event.preventDefault();
    filtersForm.reset();
  });
}

for (const button of document.querySelectorAll(".job-detail__save, .job-overview__save")) {
  button.addEventListener("click", () => {
    const pressed = button.getAttribute("aria-pressed") !== "true";
    for (const other of document.querySelectorAll(".job-detail__save, .job-overview__save")) {
      other.setAttribute("aria-pressed", String(pressed));
    }
  });
}
