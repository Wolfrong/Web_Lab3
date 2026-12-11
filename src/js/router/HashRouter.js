export class HashRouter {
  constructor(onRoute) {
    this.onRoute = onRoute;
    this.handleHashChange = () => this.resolve();
    window.addEventListener("hashchange", this.handleHashChange);
  }

  resolve() {
    const hash = window.location.hash;
    const item = hash.match(/^#\/item\/([1-9]\d*)$/);
    if (item) {
      this.onRoute({ page: "item", id: Number(item[1]) });
    } else if (!hash || hash === "#/list") {
      this.onRoute({ page: "list" });
    } else {
      this.onRoute({ page: "not-found" });
    }
  }

  navigate(target) {
    if (window.location.hash === target) {
      this.resolve();
    } else {
      window.location.hash = target;
    }
  }

  destroy() {
    window.removeEventListener("hashchange", this.handleHashChange);
  }
}
