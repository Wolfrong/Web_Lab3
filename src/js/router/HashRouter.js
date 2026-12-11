export function parseRoute(hash) {
  if (!hash || hash === "#/list") {
    return { page: "list" };
  }
  const match = hash.match(/^#\/item\/([1-9]\d*)$/);
  const id = Number(match?.[1]);
  if (match && Number.isSafeInteger(id)) {
    return { page: "item", id };
  }
  return { page: "not-found" };
}

export function routeHref(page, { id, search = "" } = {}) {
  const file = { list: "jobs", item: "job-details", apply: "apply" }[page];
  if (!file) {
    throw new Error("Unknown route target");
  }
  const query = new URLSearchParams(search).toString();
  const hash = page === "list" ? "#/list" : `#/item/${id}`;
  return `./${file}.html${query ? `?${query}` : ""}${hash}`;
}

export class HashRouter {
  constructor(onRoute) {
    this.onRoute = onRoute;
    this.lastUrl = null;
    this.handleChange = () => this.resolve();
    window.addEventListener("hashchange", this.handleChange);
    window.addEventListener("popstate", this.handleChange);
    this.skipLink = document.querySelector('.skip-link[href="#main-content"]');
    this.handleSkip = (event) => {
      const main = document.getElementById("main-content");
      if (main) {
        event.preventDefault();
        main.tabIndex = -1;
        main.focus();
        main.scrollIntoView();
      }
    };
    this.skipLink?.addEventListener("click", this.handleSkip);
  }

  resolve(force = false) {
    const url = window.location.href;
    if (!force && url === this.lastUrl) {
      return;
    }
    this.lastUrl = url;
    this.onRoute(parseRoute(window.location.hash));
  }

  update(url, replace = false) {
    if (new URL(url, window.location.href).href !== window.location.href) {
      if (replace) {
        history.replaceState(null, "", url);
      } else {
        history.pushState(null, "", url);
      }
    }
    this.resolve();
  }

  destroy() {
    window.removeEventListener("hashchange", this.handleChange);
    window.removeEventListener("popstate", this.handleChange);
    this.skipLink?.removeEventListener("click", this.handleSkip);
  }
}
