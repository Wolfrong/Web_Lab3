const filtersToggle = document.querySelector(".job-filters__toggle");
const filtersPanel = document.querySelector(".job-filters");
if (filtersToggle && filtersPanel) {
  filtersToggle.addEventListener("click", () => {
    const isOpen = filtersPanel.classList.toggle("job-filters--open");
    filtersToggle.setAttribute("aria-expanded", String(isOpen));
  });
}
for (const button of document.querySelectorAll(".job-detail__save, .job-overview__save")) {
  button.addEventListener("click", () => {
    const next = button.getAttribute("aria-pressed") !== "true";
    for (const other of document.querySelectorAll(".job-detail__save, .job-overview__save")) {
      other.setAttribute("aria-pressed", String(next));
    }
  });
}
