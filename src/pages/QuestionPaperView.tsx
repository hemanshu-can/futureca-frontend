import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import axios from "axios";
import { fetchSubject } from "../api/subjects";
import { errorMessage } from "../api/client";
import type {
  DescriptiveQuestion,
  MCQCaseStudy,
  MCQQuestion,
  SubjectDetail as SubjectDetailType,
} from "../types";

/** Inline markdown present in transcribed papers: **bold** only. */
function inline(text: string) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((chunk, i) =>
    chunk.startsWith("**") && chunk.endsWith("**") ? (
      <strong key={i}>{chunk.slice(2, -2)}</strong>
    ) : (
      chunk
    )
  );
}

/** Renders the light markdown used in transcribed question text: pipe tables, bullets, bold, paragraphs. */
function RichText({ text }: { text: string }) {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const isTableLine = (l: string) => /^\s*\|.*\|\s*$/.test(l);
  const isBullet = (l: string) => /^\s*[-*]\s+/.test(l);
  const blocks: React.ReactNode[] = [];
  let i = 0;
  while (i < lines.length) {
    if (isTableLine(lines[i])) {
      const rows: string[][] = [];
      while (i < lines.length && isTableLine(lines[i])) {
        const cells = lines[i].trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
        if (!cells.every((c) => /^:?-{2,}:?$/.test(c))) rows.push(cells);
        i++;
      }
      const [head, ...body] = rows;
      blocks.push(
        <div className="qp-table-wrap" key={blocks.length}>
          <table className="qp-table">
            {head && (
              <thead>
                <tr>{head.map((c, ci) => <th key={ci}>{inline(c)}</th>)}</tr>
              </thead>
            )}
            <tbody>
              {body.map((r, ri) => (
                <tr key={ri}>{r.map((c, ci) => <td key={ci}>{inline(c)}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }
    if (isBullet(lines[i])) {
      const items: string[] = [];
      while (i < lines.length && isBullet(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, ""));
        i++;
      }
      blocks.push(
        <ul className="qp-bullets" key={blocks.length}>
          {items.map((it, ii) => <li key={ii}>{inline(it)}</li>)}
        </ul>
      );
      continue;
    }
    if (!lines[i].trim()) {
      i++;
      continue;
    }
    const para: string[] = [];
    while (i < lines.length && lines[i].trim() && !isTableLine(lines[i]) && !isBullet(lines[i])) {
      para.push(lines[i]);
      i++;
    }
    blocks.push(
      <p className="qp-text" key={blocks.length}>
        {para.map((l, li) => (
          <span key={li}>
            {li > 0 && <br />}
            {inline(l)}
          </span>
        ))}
      </p>
    );
  }
  return <>{blocks}</>;
}

/** "A or C" style answers → ["A", "C"]. */
function optionLabels(answer: string): string[] {
  return answer
    .split(/\s+or\s+/i)
    .map((s) => s.trim().toUpperCase())
    .filter((s) => /^[A-D]$/.test(s));
}

function McqBlock({ q, showKey }: { q: MCQQuestion; showKey: boolean }) {
  const correct = optionLabels(q.answer);
  return (
    <div className="qp-q">
      <div className="qp-q-head">
        <span className="qp-q-num">Q{q.label || q.number}</span>
        {q.marks > 0 && <span className="pill">{q.marks} {q.marks === 1 ? "mark" : "marks"}</span>}
      </div>
      <RichText text={q.text} />
      <div className="qp-options">
        {q.options.map((o) => (
          <div
            className={`qp-opt${showKey && correct.includes(o.label.toUpperCase()) ? " correct" : ""}`}
            key={o.label}
          >
            <span className="qp-opt-label">{o.label}</span>
            <span className="qp-opt-text">{inline(o.text)}</span>
          </div>
        ))}
      </div>
      {showKey && (
        <div className="qp-answer">
          {correct.length ? (
            <>Answer: <b>{correct.join(" or ")}</b></>
          ) : (
            "Answer key not published for this question."
          )}
        </div>
      )}
    </div>
  );
}

function CaseStudyBlock({ cs, showKey }: { cs: MCQCaseStudy; showKey: boolean }) {
  return (
    <div className="qp-case">
      <div className="qp-case-title">{cs.title}</div>
      {cs.scenario && (
        <div className="qp-scenario">
          <RichText text={cs.scenario} />
        </div>
      )}
      {cs.questions.map((q) => (
        <McqBlock key={q.number} q={q} showKey={showKey} />
      ))}
    </div>
  );
}

/** Print-style part label; synthetic labels (e.g. "intro") are hidden. */
function partLabel(label: string): string {
  const l = (label || "").trim();
  if (!l) return "";
  if (/^[a-z]$/i.test(l) || /^[ivx]+$/i.test(l) || /^[a-z]\([ivx]+\)$/i.test(l)) return `(${l})`;
  return "";
}

function DescriptiveBlock({ q }: { q: DescriptiveQuestion }) {
  return (
    <div className="qp-desc">
      <div className="qp-q-head">
        <span className="qp-q-num">Question {q.number}</span>
        {q.marks > 0 && <span className="pill gold">{q.marks} marks</span>}
        {q.compulsory && <span className="pill teal">Compulsory</span>}
      </div>
      {q.parts.map((pt, i) => {
        const lbl = partLabel(pt.label);
        // Some transcribed "Or" branches already start with a printed "Or"/"OR:" marker.
        const text = pt.alternative
          ? pt.text.replace(/^\s*or\b[:\s]*/i, "") || pt.text
          : pt.text;
        return (
          <div className="qp-part" key={i}>
            {pt.alternative && (
              <div className="qp-or"><span>Or</span></div>
            )}
            {(lbl || pt.marks > 0) && (
              <div className="qp-part-head">
                {lbl && <span className="qp-part-label">{lbl}</span>}
                {pt.marks > 0 && <span className="qp-part-marks">{pt.marks} marks</span>}
              </div>
            )}
            <RichText text={text} />
          </div>
        );
      })}
    </div>
  );
}

export default function QuestionPaperView() {
  const { id, examKey } = useParams<{ id: string; examKey: string }>();
  const [subject, setSubject] = useState<SubjectDetailType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [locked, setLocked] = useState(false);
  const [showKey, setShowKey] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError("");
    try {
      const s = await fetchSubject(id);
      setSubject(s);
      setLocked(false);
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 403) {
        setLocked(true);
        setSubject(null);
      } else {
        setError(errorMessage(err, "Failed to load question paper"));
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setShowKey(false);
  }, [examKey]);

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner" />
      </div>
    );
  }

  if (locked) {
    return (
      <div className="empty-state">
        This subject is locked. <Link to={`/subject/${id}`}>Open the subject page</Link> to purchase it.
      </div>
    );
  }

  if (!subject) {
    return <div className="empty-state">{error || "Subject not found."}</div>;
  }

  const paper =
    (subject.questionPapers ?? []).find((p) => `${p.examMonth}-${p.examYear}` === examKey) ?? null;

  if (!paper) {
    return (
      <div className="empty-state">
        Question paper not found. <Link to={`/subject/${id}`}>Back to {subject.name}</Link>
      </div>
    );
  }

  const mcqCount = paper.mcqCaseStudies.reduce((n, c) => n + c.questions.length, 0);
  const hasAnswers = paper.mcqCaseStudies.some((c) => c.questions.some((q) => q.answer));

  return (
    <>
      <div className="subject-head">
        <div className="sh-title">
          <Link className="qp-back" to={`/subject/${subject.id}`}>← Back to {subject.name}</Link>
          <h2>{paper.examMonth} {paper.examYear} · Question Paper</h2>
          <div className="sh-badges">
            <span className="pill gold">{paper.paper}</span>
            {paper.code && <span className="pill">Booklet {paper.code}</span>}
            <span className="pill">{paper.maxMarks} marks</span>
            <span className="pill">{paper.durationHours} hours</span>
            {mcqCount > 0 && <span className="pill">{mcqCount} MCQs</span>}
            {paper.descriptive.length > 0 && (
              <span className="pill">{paper.descriptive.length} descriptive questions</span>
            )}
          </div>
        </div>
        {paper.pdfUrl && (
          <a className="btn sm" href={paper.pdfUrl} target="_blank" rel="noopener noreferrer">
            Official PDF ↗
          </a>
        )}
      </div>

      {paper.mcqCaseStudies.length > 0 && (
        <div className="card">
          <div className="card-title">
            <span>Part I · Multiple Choice Questions <span className="pill">{mcqCount}</span></span>
            {hasAnswers && (
              <label className="qp-toggle">
                <input type="checkbox" checked={showKey} onChange={(e) => setShowKey(e.target.checked)} />
                Show answer key
              </label>
            )}
          </div>
          {!hasAnswers && (
            <div className="qp-note">
              ICAI has not published suggested answers for this session yet, so the correct options are unavailable.
            </div>
          )}
          {paper.mcqCaseStudies.map((cs) => (
            <CaseStudyBlock key={cs.title} cs={cs} showKey={showKey} />
          ))}
        </div>
      )}

      {paper.descriptive.length > 0 && (
        <div className="card">
          <div className="card-title">
            <span>Part II · Descriptive Questions <span className="pill">{paper.descriptive.length}</span></span>
          </div>
          {paper.descriptive.map((q) => (
            <DescriptiveBlock key={q.number} q={q} />
          ))}
        </div>
      )}
    </>
  );
}
