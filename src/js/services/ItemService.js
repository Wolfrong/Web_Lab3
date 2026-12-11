import { api } from "../api/http.js";
import { endpoints } from "../api/endpoints.js";

export class ItemService {
  constructor(client = api) {
    this.client = client;
    this.cache = new Map();
    this.pending = new Map();
    this.ttl = 60000;
  }

  async cachedGet(path, force = false) {
    const cached = this.cache.get(path);
    if (!force && cached && Date.now() - cached.timestamp < this.ttl) {
      return structuredClone(cached.value);
    }
    if (!force && this.pending.has(path)) {
      return structuredClone(await this.pending.get(path));
    }
    const request = this.client.get(path).then(({ data }) => {
      this.cache.set(path, { value: data, timestamp: Date.now() });
      return data;
    });
    this.pending.set(path, request);
    try {
      return structuredClone(await request);
    } finally {
      if (this.pending.get(path) === request) {
        this.pending.delete(path);
      }
    }
  }

  list(force = false) {
    return this.cachedGet(endpoints.jobs, force);
  }

  find(id, force = false) {
    return this.cachedGet(`${endpoints.jobs}/${encodeURIComponent(id)}`, force);
  }

  companies(force = false) {
    return this.cachedGet(endpoints.companies, force);
  }

  async apply(payload) {
    const { data } = await this.client.post(endpoints.applications, payload);
    return data;
  }

  async setLiked(job, liked) {
    const { data } = await this.client.patch(`${endpoints.jobs}/${encodeURIComponent(job.id)}`, {
      liked: Boolean(liked),
      likes: Math.max(0, Number(job.likes || 0) + (liked ? 1 : -1))
    });
    this.cache.clear();
    return data;
  }

  async setSaved(job, saved) {
    const { data } = await this.client.patch(`${endpoints.jobs}/${encodeURIComponent(job.id)}`, {
      saved: Boolean(saved),
      savedCount: Math.max(0, Number(job.savedCount || 0) + (saved ? 1 : -1))
    });
    this.cache.clear();
    return data;
  }
}
