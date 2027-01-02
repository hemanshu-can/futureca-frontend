import { Link } from "react-router-dom";
import type { SubjectMeta, SubjectProgressSummary } from "../types";
import { inr } from "../lib/format";

interface SubjectCardProps {
  subject: SubjectMeta;
  /** Undefined until progress has loaded. */
  progress?: SubjectProgressSummary;
  buying: boolean;
  onBuy: (id: string) => void;
}

export default function SubjectCard({ subject, progress, buying, onBuy }: SubjectCardProps) {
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
      {progress && (
        <div className="sc-meta">
          <span><b>{progress.modules}</b> modules</span>
          <span><b>{progress.chapters}</b> chapters</span>
          <span><b>{progress.topics}</b> topics</span>
        </div>
      )}
      <div className="sc-bar">
        <div className="sc-bar-head"><span>Mastery</span><span>{progress ? `${progress.pct}%` : "-"}</span></div>
        <div className="bar-track">
          <div className="bar-fill" style={{ width: `${progress?.pct ?? 0}%`, background: subject.color }} />
        </div>
      </div>
      <span className="sc-open">Open subject →</span>
    </Link>
  );
}
