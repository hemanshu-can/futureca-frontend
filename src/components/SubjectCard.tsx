import { Link } from "react-router-dom";
import type { SubjectMeta } from "../types";
import type { SubjectProgress } from "../lib/progress";
import { inr } from "../lib/format";

export interface SubjectCounts {
  modules: number;
  chapters: number;
  topics: number;
}

interface SubjectCardProps {
  subject: SubjectMeta;
  progress: SubjectProgress;
  counts?: SubjectCounts;
  buying: boolean;
  onBuy: (id: string) => void;
}

export default function SubjectCard({ subject, progress, counts, buying, onBuy }: SubjectCardProps) {
  if (!subject.owned) {
    return (
      <div className="subject-card locked subject-progress-card">
        <div className="sc-top">
          <span className="sc-dot" style={{ background: subject.color }} />
          <span className="sc-paper">{subject.paper} · {subject.exam}</span>
        </div>
        <div className="sc-name">{subject.name}</div>
        <div className="sc-lock">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="5" y="11" width="14" height="9" rx="2" />
            <path d="M8 11V8a4 4 0 0 1 8 0v3" />
          </svg>
          Locked · {inr(subject.price)}
        </div>
        <button className="sc-open sc-buy-dash" onClick={() => onBuy(subject.id)} disabled={buying}>
          {buying ? "Processing…" : `Buy · ${inr(subject.price)}`}
        </button>
      </div>
    );
  }

  return (
    <Link to={`/subject/${subject.id}`} className="subject-card subject-progress-card">
      <div className="sc-top">
        <span className="sc-dot" style={{ background: subject.color }} />
        <span className="sc-paper">{subject.paper} · {subject.exam}</span>
      </div>
      <div className="sc-name">{subject.name}</div>
      {counts && (
        <div className="sc-meta">
          <span><b>{counts.modules}</b> modules</span>
          <span><b>{counts.chapters}</b> chapters</span>
          <span><b>{counts.topics}</b> topics</span>
        </div>
      )}
      <div className="sc-bar">
        <div className="sc-bar-head"><span>Mastery</span><span>{progress.pct}%</span></div>
        <div className="bar-track">
          <div className="bar-fill" style={{ width: `${progress.pct}%`, background: subject.color }} />
        </div>
      </div>
      <span className="sc-open">Open subject →</span>
    </Link>
  );
}
