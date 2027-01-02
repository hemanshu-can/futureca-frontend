import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from "axios";
import { api } from "../api/client";
import type { PlannerPreferences, PlannerQuestion, PlannerTask, PlannerView } from "../types";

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
  body?: { add?: string[]; remove?: string[]; message?: string; programId?: string; subjectId?: string } & Partial<PlannerPreferences>;
}

export class FakeApi {
  role: "user" | "admin" = "user";
  owned = ["fr", "afm"];
  mastered: Record<string, Set<string>> = { fr: new Set(["1::1::x"]), afm: new Set() };
  requests: LoggedRequest[] = [];
  plannerEnabled = false;
  /** Programs the student can choose from, and the chosen one. */
  programIds = ["ca-final"];
  programId = "ca-final";
  hasPlan = false;
  /** The agent asks for the study plan form in its next answer. */
  showForm = false;
  preferences: PlannerPreferences | null = null;
  focus: string | null = null;
  /** Whether the program has an upcoming exam date; if not, the planner asks for it. */
  examKnown = true;
  /** Answers so far; null until the questions have started. */
  answers: Partial<PlannerPreferences> | null = null;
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

  private program(id: string) {
    const inter = id === "ca-inter";
    return {
      id, name: inter ? "CA Inter" : "CA Finals", description: "", level: "final", isDefault: !inter, subjects: [], metadata: {},
      attempts: [],
      nextAttempt: {
        label: inter ? "Jan 2032" : "Nov 2031", startDate: inter ? "2032-01-06" : "2031-11-04", endDate: "2032-01-20", groups: [],
      },
    };
  }

  private question(): PlannerQuestion | null {
    const ids = ["examDate", "subjects", "weekdayMinutes", "weekendMinutes", "weakSubjects", "daysOff"] as const;
    const id = ids.find((i) => this.answers && !(i in this.answers) && !(i === "examDate" && this.examKnown));
    const subjects = [{ id: "fr", name: "Reporting" }, { id: "afm", name: "Finance" }];
    return id && !this.hasPlan ? { id, text: `Ask ${id}?`, subjects } : null;
  }

  private plannerView(): PlannerView {
    const question = this.question();
    const task = (topicKey: string | null, chapter: string): PlannerTask => ({
      kind: topicKey ? "study" : "revise", subjectId: "fr", subject: "FR", chapter, topicKey,
      topic: topicKey && `Plan ${topicKey}`, minutes: 45, done: !!topicKey && this.mastered.fr.has(topicKey),
      reason: "about 5 marks · 0% done",
    });
    const setup = { subjects: [{ id: "fr", name: "Reporting" }, { id: "afm", name: "Finance" }], preferences: this.preferences };
    if (!this.hasPlan) return { setup, focus: null, question, plan: null, today: { date: "2027-01-04", tasks: [] }, next: null };
    return {
      setup,
      focus: { subjects: setup.subjects, selected: this.focus },
      question,
      plan: {
        examDate: "2027-05-01", daysLeft: 117, weekdayMinutes: 90, weekendMinutes: 90,
        subjects: [{ id: "fr", name: "FR" }], deferredTopics: 3,
      },
      today: { date: "2027-01-04", tasks: [task("1::2::x", "Chapter B"), task(null, "Chapter A")] },
      next: { date: "2027-01-05", tasks: [task("1::2::y", "Chapter B")] },
    };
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
        return { user: { id: "u", name: "Student", email: "student@example.com", role: this.role } };
      case "GET /admin/users": {
        const user = (id: string, name: string, done: number) => ({
          id, name, email: `${id}@example.com`, role: "user", createdAt: "2027-01-01", purchasedSubjects: 0,
          program: id === "a" ? { id: "ca-final", name: "CA Finals" } : null,
          progress: {
            subjects: [{ subjectId: "fr", name: "Subject fr", done, total: 4, pct: done * 25 }],
            overall: { done, total: 4, pct: done * 25 },
            lastCompletedAt: done ? "2027-01-02" : null,
          },
        });
        return { users: [user("a", "Asha", 3), user("b", "Bala", 0)] };
      }
      case "GET /programs/current":
        return { program: this.program(this.programId) };
      case "PUT /programs/current":
        this.programId = body?.programId ?? "";
        return { program: this.program(this.programId) };
      case "GET /programs":
        return { programs: this.programIds.map((id) => this.program(id)) };
      case "GET /planner":
        return this.plannerEnabled
          ? { enabled: true, ...this.plannerView(), messages: [] }
          : { enabled: false, messages: [] };
      case "POST /planner/questions":
      case "POST /planner/answers": {
        this.answers = { ...this.answers, ...(body as Partial<PlannerPreferences>) };
        const question = this.question();
        this.hasPlan = !question;
        const message = (role: "user" | "assistant", content: string) => ({ role, content, at: "2027-01-04" });
        return {
          messages: [message("user", `Said ${JSON.stringify(body ?? {})}`), message("assistant", question?.text ?? "Your plan is ready.")],
          ...this.plannerView(),
        };
      }
      case "PUT /planner/focus":
        this.focus = body?.subjectId ?? null;
        return { messages: [{ role: "assistant", content: `Focus set: ${this.focus}`, at: "2027-01-04" }], ...this.plannerView() };
      case "PUT /planner/preferences":
        this.hasPlan = true;
        this.preferences = { ...this.preferences, ...(body as PlannerPreferences) };
        return { reply: { role: "assistant", content: "Your plan is ready.", at: "2027-01-04" }, ...this.plannerView() };
      case "POST /planner/chat":
        this.hasPlan ||= !this.showForm;
        return { showForm: this.showForm, reply: { role: "assistant", content: `<b>Re:</b> ${body?.message}`, at: "2027-01-04" }, ...this.plannerView() };
      case "GET /notifications":
        return { notifications: [] };
      case "GET /subjects":
        return { subjects: (this.programId === "ca-inter" ? ["law"] : ["fr", "afm", "dt"]).map(meta) };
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
