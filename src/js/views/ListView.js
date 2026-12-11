const element = (tag, className, content) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content !== undefined) node.textContent = String(content);
  return node;
};

const daysSincePosting = (dateString) => {
  const posted = new Date(`${dateString}T00:00:00Z`);
  if (Number.isNaN(posted.getTime())) return "Recently posted";
  const now = new Date();
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const days = Math.max(0, Math.floor((today - posted.getTime()) / 86400000));
  if (days === 0) return "Today";
  return `${days} ${days === 1 ? "day" : "days"} ago`;
};

const capitalizeLevel = (level) => {
  const value = String(level || "");
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : "";
};

const createLogoPlaceholder = () => {
  const logo = element("div", "job-card__logo");
  logo.setAttribute("aria-hidden", "true");
  const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  icon.setAttribute("viewBox", "0 0 24 24");
  icon.setAttribute("fill", "none");
  icon.setAttribute("stroke", "currentColor");
  icon.setAttribute("stroke-width", "1.8");
  icon.setAttribute("stroke-linecap", "round");
  icon.setAttribute("stroke-linejoin", "round");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", "M3 8h18v11H3z M8 8V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v3 M3 12c3 2 6 3 9 3s6-1 9-3 M11 14h2");
  icon.append(path);
  logo.append(icon);
  return logo;
};

export class ListView {
  constructor(container, service, onOpen) {
    this.container = container;
    this.service = service;
    this.onOpen = onOpen;
  }

  async toggleSaved(job, button) {
    const previous = Boolean(job.saved);
    job.saved = !previous;
    this.updateSaveButton(button, job);
    button.disabled = true;
    try {
      const updated = await this.service.setSaved(job, job.saved);
      Object.assign(job, updated);
      this.updateSaveButton(button, job);
    } catch {
      job.saved = previous;
      this.updateSaveButton(button, job);
      button.title = "Could not save. Please retry.";
    } finally {
      button.disabled = false;
    }
  }

  updateSaveButton(button, job) {
    const saved = Boolean(job.saved);
    button.setAttribute("aria-pressed", String(saved));
    button.setAttribute("aria-label", `${saved ? "Remove saved job" : "Save job"}: ${job.title}`);
    button.title = saved ? "Remove from saved jobs" : "Save job";
  }

  render(jobs, variant = "catalog") {
    this.container.replaceChildren();
    for (const job of jobs) {
      const card = element("article", "job-card");
      const title = element("h3", "job-card__title");
      const link = element("a", "", job.title);
      link.href = this.onOpen ? `#/item/${job.id}` : `./job-details.html#/item/${job.id}`;
      link.addEventListener("click", (event) => {
        if (this.onOpen) {
          event.preventDefault();
          this.onOpen(job.id);
        }
      });
      title.append(link);

      if (variant === "home") {
        card.classList.add("job-card--home");
        const employment = element("span", "job-card__contract", job.employmentType || "Full-time");
        const salary = element("span", "job-card__salary", `Salary: ${job.salary.replace("–", " - ")}`);
        const salaryRow = element("div", "job-card__salary-row");
        salaryRow.append(employment, salary);

        const employer = element("div", "job-card__employer");
        const logo = element("span", "job-card__employer-logo");
        logo.setAttribute("aria-hidden", "true");
        const details = element("div", "job-card__employer-details");
        details.append(
          element("strong", "job-card__employer-name", job.company),
          element("span", "job-card__employer-location", job.location)
        );

        const save = element("button", "job-card__save");
        save.type = "button";
        const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        icon.setAttribute("viewBox", "0 0 24 24");
        icon.setAttribute("class", "job-card__save-icon");
        icon.setAttribute("aria-hidden", "true");
        const outline = document.createElementNS("http://www.w3.org/2000/svg", "path");
        outline.setAttribute("d", "M6 3.5h12a1 1 0 0 1 1 1V21l-7-4.7L5 21V4.5a1 1 0 0 1 1-1Z");
        icon.append(outline);
        save.append(icon);
        this.updateSaveButton(save, job);
        save.addEventListener("click", () => this.toggleSaved(job, save));

        employer.append(logo, details, save);
        card.append(title, salaryRow, employer);
        this.container.append(card);
        continue;
      }

      const salary = element("strong", "job-card__salary", job.salary);
      const posted = element("span", "job-card__posted", daysSincePosting(job.date));
      const salaryInfo = element("div", "job-card__salary-info");
      salaryInfo.append(salary, posted);
      const company = element("p", "job-card__company", `${job.company} · ${job.location} · ${capitalizeLevel(job.level)}`);
      const tags = element("ul", "job-card__tags");
      for (const value of job.stack || []) tags.append(element("li", "", value));

      const save = element("button", "job-card__save");
      save.type = "button";
      const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      icon.setAttribute("viewBox", "0 0 24 24");
      icon.setAttribute("class", "job-card__save-icon");
      icon.setAttribute("aria-hidden", "true");
      const outline = document.createElementNS("http://www.w3.org/2000/svg", "path");
      outline.setAttribute("d", "M6 3.5h12a1 1 0 0 1 1 1V21l-7-4.7L5 21V4.5a1 1 0 0 1 1-1Z");
      icon.append(outline);
      save.append(icon);
      this.updateSaveButton(save, job);
      save.addEventListener("click", () => this.toggleSaved(job, save));

      const apply = element("a", "job-card__apply", "Apply");
      apply.href = `./apply.html#/item/${job.id}`;
      const actions = element("div", "job-card__buttons");
      actions.append(save, apply);
      const body = element("div", "job-card__content");
      body.append(title, company, tags);
      const side = element("div", "job-card__aside");
      side.append(salaryInfo, actions);
      if (variant === "home") {
        card.classList.add("job-card--home");
        card.append(body, side);
      } else {
        card.append(createLogoPlaceholder(), body, side);
      }
      this.container.append(card);
    }
  }
}
