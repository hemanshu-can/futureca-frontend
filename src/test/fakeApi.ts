import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from "axios";
import { api } from "../api/client";

/** In-memory stand-in for the backend, plugged in below axios. */
const TOPICS = ["x", "y", "z"].map((id) => ({ id, name: `Topic ${id}` }));
// Chapter "2" is stored before "1", so positional keys would be wrong.
const MODULES = [
  {
    id: "1",
    name: "Module",
    subtitle: "",
    chapters: [
      { id: "2", name: "Chapter B", marks: 5, tagline: "", description: "", subChapters: TOPICS },
      { id: "1", name: "Chapter A", marks: 5, tagline: "", description: "", subChapters: TOPICS.slice(0, 1) },
    ],
  },
];
const KEYS = MODULES.flatMap((m) => m.chapters.flatMap((c) => c.subChapters.map((t) => `${m.id}::${c.id}::${t.id}`)));

export interface LoggedRequest {
  route: string;
  body?: { add?: string[]; remove?: string[] };
}

export class FakeApi {
  owned = ["fr", "afm"];
  mastered: Record<string, Set<string>> = { fr: new Set(["1::1::x"]), afm: new Set() };
  requests: LoggedRequest[] = [];
  /** Routes that answer 500. */
  failing = new Set<string>();
  /** Delays (ms) for the next PUTs, first one first. */
  putDelays: number[] = [];

  install(): void {
    api.defaults.adapter = (config) => this.handle(config);
  }

  saves(): LoggedRequest[] {
    return this.requests.filter((r) => r.route.startsWith("PUT"));
  }

  private counts(slug: string) {
    const done = KEYS.filter((k) => this.mastered[slug].has(k)).length;
    return { done, total: KEYS.length, pct: Math.round((done / KEYS.length) * 100) };
  }

  private async handle(config: InternalAxiosRequestConfig): Promise<AxiosResponse> {
    const route = `${config.method?.toUpperCase()} ${config.url}`;
    const body: LoggedRequest["body"] = config.data ? JSON.parse(config.data) : undefined;
    this.requests.push({ route, body });
    await new Promise((r) => setTimeout(r, (route.startsWith("PUT") && this.putDelays.shift()) || 1));

    const data = this.failing.has(route) ? undefined : this.respond(route, body);
    const response: AxiosResponse = {
      data: data ?? { message: "Server says no" },
      status: data ? 200 : 500,
      statusText: "",
      headers: {},
      config,
    };
    if (!data) throw new AxiosError("Request failed", "ERR_BAD_RESPONSE", config, null, response);
    return response;
  }

  private respond(route: string, body: LoggedRequest["body"]): object | undefined {
    const meta = (id: string) => ({
      id, name: `Subject ${id}`, short: `nav-${id}`, paper: "P", exam: "E", totalMarks: 100,
      color: "#fff", desc: "", price: 10, isFree: false, owned: this.owned.includes(id),
    });
    const entries = (slug: string) => [...this.mastered[slug]].map((key) => ({ key, completedAt: "2027-01-01" }));

    switch (route) {
      case "GET /auth/me":
        return { user: { id: "u", name: "Student", email: "student@example.com", role: "user" } };
      case "GET /notifications":
        return { notifications: [] };
      case "GET /subjects":
        return { subjects: ["fr", "afm", "dt"].map(meta) };
      case "GET /progress": {
        const subjects = this.owned.map((id) => ({
          subjectId: id, ...this.counts(id), modules: 1, chapters: 2, topics: KEYS.length,
        }));
        const done = subjects.reduce((n, s) => n + s.done, 0);
        const total = subjects.reduce((n, s) => n + s.total, 0);
        return { subjects, overall: { done, total, pct: Math.round((done / total) * 100) } };
      }
      case "DELETE /progress":
        Object.values(this.mastered).forEach((keys) => keys.clear());
        return { reset: true };
    }

    const [, action, slug] = /^(GET \/subjects|PUT \/progress)\/(\w+)$/.exec(route) ?? [];
    if (!slug || !this.owned.includes(slug)) return undefined;
    if (action === "GET /subjects") {
      return { subject: { ...meta(slug), modules: MODULES, questionPapers: [], progress: { mastered: entries(slug) } } };
    }
    if ([...(body?.add ?? []), ...(body?.remove ?? [])].some((k) => !KEYS.includes(k))) return undefined;
    body?.add?.forEach((k) => this.mastered[slug].add(k));
    body?.remove?.forEach((k) => this.mastered[slug].delete(k));
    return { subjectId: slug, mastered: entries(slug), ...this.counts(slug) };
  }
}
