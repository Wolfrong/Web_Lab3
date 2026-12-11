export class Paginator {
  constructor(pageSize = 5) {
    this.pageSize = pageSize;
  }

  slice(items, page) {
    const pages = Math.max(1, Math.ceil(items.length / this.pageSize));
    const current = Math.max(1, Math.min(Number(page) || 1, pages));
    return { entries: items.slice((current - 1) * this.pageSize, current * this.pageSize), current, pages };
  }

  render(container, current, pages, onPage) {
    container.replaceChildren();
    const list = document.createElement("ol");
    list.className = "pagination__list";
    for (const value of ["previous", ...Array.from({ length: pages }, (_, i) => i + 1), "next"]) {
      const item = document.createElement("li");
      item.className = "pagination__item";
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = value === "previous" ? "‹" : value === "next" ? "›" : String(value);
      button.disabled = (value === "previous" && current === 1) || (value === "next" && current === pages);
      button.setAttribute("aria-label", value === "previous" ? "Previous page" : value === "next" ? "Next page" : `Page ${value}`);
      if (value === current) {
        button.setAttribute("aria-current", "page");
      }
      button.addEventListener("click", () => onPage(value === "previous" ? current - 1 : value === "next" ? current + 1 : value));
      item.append(button);
      list.append(item);
    }
    container.append(list);
  }
}
