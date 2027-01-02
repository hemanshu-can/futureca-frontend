import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useOutletContext, useParams } from "react-router-dom";
import axios from "axios";
import { fetchSubject } from "../api/subjects";
import { purchaseSubject } from "../api/purchases";
import { errorMessage } from "../api/client";
import type { AppData } from "../components/AppLayout";
import { useProgress } from "../context/ProgressContext";
import type { Chapter, SubTopic, SubjectDetail as SubjectDetailType } from "../types";
import { inr } from "../lib/format";
import { topicKey } from "../lib/topicKey";

interface FlatChapter extends Chapter {
  /** UI key for the tree's open/selected state. */
  key: string;
  moduleId: string;
  moduleIdx: number;
  num: number;
}

/** Progress keys of every topic in a chapter. */
function chapterKeys(ch: FlatChapter): string[] {
  return ch.subChapters.map((t) => topicKey(ch.moduleId, ch.id, t.id));
}

const CHEVRON = (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
    <path d="M9 6l6 6-6 6" />
  </svg>
);

const SEARCH_ICON = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="11" cy="11" r="7" />
    <path d="M21 21l-4.3-4.3" />
  </svg>
);

const FOLDER_ICON = (
  <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
    <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
  </svg>
);

export default function SubjectDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { subjects, refreshSubjects } = useOutletContext<AppData>();
  const [subject, setSubject] = useState<SubjectDetailType | null>(null);
  const [locked, setLocked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [buying, setBuying] = useState(false);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [mastered, setMastered] = useState<Set<string>>(new Set());
  const { applyUpdate } = useProgress();
  const currentId = useRef(id);
  currentId.current = id;

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError("");
    try {
      const s = await fetchSubject(id);
      setSubject(s);
      setLocked(false);
      setSelected(null);
      setQuery("");
      setOpen({});
      setMastered(new Set(s.progress.mastered.map((e) => e.key)));
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 403) {
        setLocked(true);
        setSubject(null);
      } else {
        setError(errorMessage(err, "Failed to load subject"));
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleBuy() {
    if (!id) return;
    setBuying(true);
    setError("");
    try {
      await purchaseSubject(id);
      await refreshSubjects();
      await load();
    } catch (err) {
      setError(errorMessage(err, "Purchase failed"));
    } finally {
      setBuying(false);
    }
  }

  const meta = subjects.find((s) => s.id === id);

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner" />
      </div>
    );
  }

  if (locked) {
    return (
      <div className="paywall">
        <div className="paywall-icon">
          <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="5" y="11" width="14" height="9" rx="2" />
            <path d="M8 11V8a4 4 0 0 1 8 0v3" />
          </svg>
        </div>
        <h2>{meta ? meta.name : "This subject"} is locked</h2>
        <p>Purchase it to access the full chapter-wise syllabus, marks weightage and study material.</p>
        <div className="price">{inr(meta?.price ?? 1299)}</div>
        {error && <div className="auth-error">{error}</div>}
        <button className="btn gold" onClick={handleBuy} disabled={buying} style={{ width: "100%" }}>
          {buying ? "Processing…" : "Buy & unlock"}
        </button>
      </div>
    );
  }

  if (!subject) {
    return <div className="empty-state">{error || "Subject not found."}</div>;
  }

  const flat: FlatChapter[] = [];
  let running = 1;
  subject.modules.forEach((m, mi) =>
    m.chapters.forEach((c, ci) => {
      flat.push({ key: `m${mi}-c${ci}`, moduleId: m.id, moduleIdx: mi, num: running, ...c });
      running++;
    })
  );

  const totalTopics = flat.reduce((n, c) => n + c.subChapters.length, 0);
  const subjDone = flat.flatMap(chapterKeys).filter((k) => mastered.has(k)).length;
  const subjPct = totalTopics ? Math.round((subjDone / totalTopics) * 100) : 0;
  const maxMarks = Math.max(...flat.map((c) => c.marks), 1);

  const ql = query.trim().toLowerCase();

  const chapProgress = (ch: FlatChapter) => {
    const total = ch.subChapters.length;
    const done = chapterKeys(ch).filter((k) => mastered.has(k)).length;
    return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
  };

  const toggleOpen = (key: string) => setOpen((prev) => ({ ...prev, [key]: !prev[key] }));

  const setAll = (openAll: boolean) => {
    const next: Record<string, boolean> = {};
    if (openAll) {
      subject.modules.forEach((m, mi) => {
        next[`m${mi}`] = true;
        m.chapters.forEach((_, ci) => {
          next[`m${mi}-c${ci}`] = true;
        });
      });
    }
    setOpen(next);
  };

  /** Tick or untick topics right away, save in one request, undo on failure. */
  const setTopics = async (keys: string[], done: boolean) => {
    const changed = keys.filter((k) => mastered.has(k) !== done);
    if (changed.length === 0) return;
    const mark = (value: boolean) =>
      setMastered((prev) => {
        const next = new Set(prev);
        changed.forEach((k) => (value ? next.add(k) : next.delete(k)));
        return next;
      });

    setError("");
    mark(done);
    try {
      await applyUpdate(subject.id, done ? { add: keys } : { remove: keys });
    } catch (err) {
      // The user may have moved on to another subject in the meantime.
      if (currentId.current !== subject.id) return;
      mark(!done);
      setError(errorMessage(err, "Could not save your progress. Please try again."));
    }
  };

  const toggleSub = (ch: FlatChapter, topic: SubTopic) => {
    setSelected(ch.key);
    const k = topicKey(ch.moduleId, ch.id, topic.id);
    void setTopics([k], !mastered.has(k));
  };

  const setChapter = (ch: FlatChapter, done: boolean) => void setTopics(chapterKeys(ch), done);

  const selectedChapter = flat.find((c) => c.key === selected) ?? null;

  const MONTH_ORDER: Record<string, number> = { January: 1, May: 5, September: 9, November: 11 };
  const questionPapers = [...(subject.questionPapers ?? [])].sort(
    (a, b) => b.examYear - a.examYear || (MONTH_ORDER[b.examMonth] ?? 0) - (MONTH_ORDER[a.examMonth] ?? 0)
  );
  const paperMcqCount = (p: (typeof questionPapers)[number]) =>
    p.mcqCaseStudies.reduce((n, c) => n + c.questions.length, 0);

  return (
    <>
      <div className="subject-head">
        <div className="sh-title">
          <h2>{subject.name}</h2>
          <div className="sh-badges">
            <span className="pill gold">{subject.paper}</span>
            <span className="pill">{subject.exam}</span>
            <span className="pill">{subject.totalMarks} marks</span>
            <span className="pill">{subject.modules.length} modules</span>
            <span className="pill">{flat.length} chapters</span>
            <span className="pill">{totalTopics} topics</span>
          </div>
        </div>
        <div className="subject-progress">
          <div className="sp-head"><span>Mastery</span><b>{subjDone}/{totalTopics} · {subjPct}%</b></div>
          <div className="bar-track">
            <div className="bar-fill" style={{ width: `${subjPct}%`, background: subject.color }} />
          </div>
        </div>
      </div>

      {error && <div className="auth-error">{error}</div>}

      <div className="explorer">
        <div className="tree-pane">
          <div className="tree-toolbar">
            <div className="search-box">
              {SEARCH_ICON}
              <input
                type="text"
                placeholder="Search chapters & topics…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {query && (
                <button className="search-clear" onClick={() => setQuery("")} aria-label="Clear search">&times;</button>
              )}
            </div>
            <div className="tree-actions">
              <button className="mini-btn" onClick={() => setAll(true)}>Expand all</button>
              <button className="mini-btn" onClick={() => setAll(false)}>Collapse all</button>
            </div>
          </div>

          <div className="tree-scroll">
            {subject.modules.map((m, mi) => {
              const moduleKey = `m${mi}`;
              let visibleChapters: FlatChapter[] = flat.filter((c) => c.moduleIdx === mi);
              if (ql) {
                visibleChapters = visibleChapters.filter((c) => {
                  const chapMatch = (c.name + " " + c.tagline).toLowerCase().includes(ql);
                  const anySub = c.subChapters.some((sub) => sub.name.toLowerCase().includes(ql));
                  return chapMatch || anySub;
                });
              }
              if (ql && visibleChapters.length === 0) return null;
              const modOpen = ql ? true : !!open[moduleKey];
              return (
                <div className="mod" key={moduleKey}>
                  <button className="mod-head" onClick={() => toggleOpen(moduleKey)}>
                    <span className={`chev${modOpen ? " open" : ""}`}>{CHEVRON}</span>
                    <span className="mod-name">{m.name}</span>
                    <span className="mod-count">{m.chapters.length} ch</span>
                  </button>
                  {modOpen && (
                    <div className="mod-body">
                      <div className="chap-list">
                        {visibleChapters.map((c) => {
                          const chapMatch = !ql || (c.name + " " + c.tagline).toLowerCase().includes(ql);
                          const chapOpen = ql ? true : !!open[c.key];
                          const pr = chapProgress(c);
                          const dotCls = pr.total && pr.done === pr.total ? "full" : pr.done > 0 ? "part" : "none";
                          return (
                            <div className="chap" key={c.key}>
                              <button
                                className={`chap-row${selected === c.key ? " selected" : ""}`}
                                onClick={() => setSelected(c.key)}
                              >
                                <span className={`chev${chapOpen ? " open" : ""}`} onClick={(e) => { e.stopPropagation(); toggleOpen(c.key); }}>
                                  {CHEVRON}
                                </span>
                                <span className="chap-idx">{String(c.num).padStart(2, "0")}</span>
                                <span className="chap-name">{c.name}</span>
                                <span className="chap-marks">{c.marks}</span>
                                <span className={`chap-dot ${dotCls}`} />
                              </button>
                              {chapOpen && (
                                <div className="chap-body">
                                  <div className="sub-list">
                                    {c.subChapters.map((sub) => {
                                      if (ql && !chapMatch && !sub.name.toLowerCase().includes(ql)) return null;
                                      const k = topicKey(c.moduleId, c.id, sub.id);
                                      const done = mastered.has(k);
                                      return (
                                        <div
                                          className={`sub-item${done ? " done" : ""}`}
                                          key={sub.id}
                                          onClick={() => toggleSub(c, sub)}
                                        >
                                          <input type="checkbox" className="sub-check" checked={done} readOnly tabIndex={-1} />
                                          <span className="sub-text">{sub.name}</span>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="detail-pane">
          <div className="detail-scroll">
            {!selectedChapter ? (
              <div className="detail-empty" style={{ alignItems: "stretch", textAlign: "left", gap: 16, padding: 20 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div className="de-ico">{FOLDER_ICON}</div>
                  <div>
                    <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: "var(--fs-xl)", color: "var(--text)" }}>{subject.name}</div>
                    <div style={{ fontSize: "var(--fs-sm)", color: "var(--text-faint)" }}>{subject.paper} · {subject.exam}</div>
                  </div>
                </div>
                <p style={{ fontSize: "var(--fs-base)", color: "var(--text-dim)" }}>{subject.desc}</p>
                <p style={{ fontSize: "var(--fs-base)", color: "var(--text-faint)" }}>
                  Select a chapter in the tree to read its overview and tick off sub-topics. The number on each chapter is its indicative weightage (marks out of {subject.totalMarks}).
                </p>
              </div>
            ) : (
              <div className="detail-chapter">
                <div className="dc-tag">Chapter {selectedChapter.num}</div>
                <div className="dc-name">{selectedChapter.name}</div>
                <div className="dc-meta">
                  <span className="pill gold">{selectedChapter.marks} marks (indicative)</span>
                  <span className="pill">{selectedChapter.tagline}</span>
                  <span className="pill teal">{chapProgress(selectedChapter).done}/{chapProgress(selectedChapter).total} topics done</span>
                </div>
                <div className="dc-desc">{selectedChapter.description}</div>
                <div className="dc-progress">
                  <div className="dcp-head"><span>Chapter mastery</span><b>{chapProgress(selectedChapter).pct}%</b></div>
                  <div className="bar-track">
                    <div className="bar-fill" style={{ width: `${chapProgress(selectedChapter).pct}%`, background: subject.color }} />
                  </div>
                </div>
                <div className="dc-actions">
                  <button className="btn teal" onClick={() => setChapter(selectedChapter, true)}>Mark all done</button>
                  <button className="btn" onClick={() => setChapter(selectedChapter, false)}>Clear chapter</button>
                </div>
                <div className="dc-weight">
                  <div className="dcw-head"><span>Weightage vs. highest-weight chapter</span><b>{selectedChapter.marks}/{maxMarks}</b></div>
                  <div className="bar-track">
                    <div className="bar-fill" style={{ width: `${(selectedChapter.marks / maxMarks) * 100}%`, background: "var(--gold)" }} />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {questionPapers.length > 0 && (
        <div className="card" style={{ marginTop: 20 }}>
          <div className="card-title">
            Question Papers
            <span className="pill gold">{questionPapers.length} papers</span>
          </div>
          <div className="qp-list">
            {questionPapers.map((p) => (
              <button
                key={`${p.examMonth}-${p.examYear}`}
                className="qp-row"
                onClick={() => navigate(`/subject/${subject.id}/paper/${p.examMonth}-${p.examYear}`)}
              >
                <span className="qp-date">
                  <span className="qp-month">{p.examMonth}</span>
                  <span className="qp-year">{p.examYear}</span>
                </span>
                <span className="qp-info">
                  <span className="qp-title">{p.paper}</span>
                  <span className="qp-sub">
                    {paperMcqCount(p)} MCQs · {p.descriptive.length} descriptive · {p.maxMarks} marks · {p.durationHours} hrs
                  </span>
                </span>
                {p.code && <span className="pill">{p.code}</span>}
                <span className="qp-open">
                  Open <span className="chev open">{CHEVRON}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="card" style={{ marginTop: 20 }}>
        <div className="card-title">AI Analysed Weightage (indicative) <span className="pill">{subject.totalMarks} marks</span></div>
        <div className="wlist">
          {[...flat].sort((a, b) => b.marks - a.marks).map((c, i) => (
            <div className="wrow" key={c.key}>
              <span className="w-num">{i + 1}</span>
              <span className="w-name">{c.name}</span>
              <span className="w-track bar-track">
                <span className="bar-fill" style={{ width: `${(c.marks / maxMarks) * 100}%`, background: "var(--gold)" }} />
              </span>
              <span className="w-marks">{c.marks}</span>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
