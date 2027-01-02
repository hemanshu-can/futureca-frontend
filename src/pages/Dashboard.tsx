import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import SubjectCard from "../components/SubjectCard";
import { purchaseSubject } from "../api/purchases";
import type { AppData } from "../components/AppLayout";
import { useProgress } from "../context/ProgressContext";
import { useNextExam } from "../context/ProgramContext";

const QUOTES = [
  { text: "The secret of getting ahead is getting started.", author: "Mark Twain" },
  { text: "It always seems impossible until it's done.", author: "Nelson Mandela" },
  { text: "Success is the sum of small efforts, repeated day in and day out.", author: "Robert Collier" },
  { text: "The future depends on what you do today.", author: "Mahatma Gandhi" },
  { text: "Don't watch the clock; do what it does. Keep going.", author: "Sam Levenson" },
  { text: "A goal without a plan is just a wish.", author: "Antoine de Saint-Exupéry" },
  { text: "It does not matter how slowly you go as long as you do not stop.", author: "Confucius" },
  { text: "Believe you can and you're halfway there.", author: "Theodore Roosevelt" },
  { text: "Quality is not an act, it is a habit.", author: "Aristotle" },
  { text: "Discipline is the bridge between goals and accomplishment.", author: "Jim Rohn" },
  { text: "Don't count the days, make the days count.", author: "Muhammad Ali" },
  { text: "The expert in anything was once a beginner.", author: "Helen Hayes" },
];

const AI_TIPS = [
  "Focus on high-weightage chapters first, then circle back to revise the lighter ones for balanced coverage.",
  "Attempt one past-paper question daily and write your answers in exam-style language under timed conditions.",
  "Spend 15 minutes revising yesterday's topics before starting new material — spaced repetition sticks best.",
  "Alternate between theory-heavy and problem-based subjects each day to keep focus sharp and avoid fatigue.",
];

function computeRemaining(examDate: Date, now: number) {
  const diff = examDate.getTime() - now;
  const total = Math.max(0, Math.floor(diff / 1000));
  return {
    over: diff <= 0,
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    mins: Math.floor((total % 3600) / 60),
    secs: total % 60,
  };
}

export default function Dashboard() {
  const { subjects, subjectsLoaded, refreshSubjects } = useOutletContext<AppData>();
  const { summary } = useProgress();
  const examDate = new Date(`${useNextExam().date}T00:00:00`);
  const [buying, setBuying] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const overall = summary?.overall;

  const remaining = computeRemaining(examDate, now);
  const quote = QUOTES[Math.floor(now / 86400000) % QUOTES.length];
  const aiTip = AI_TIPS[Math.floor(now / 3600000) % AI_TIPS.length];

  const liveSubjects = subjects.filter((s) => s.owned).length;
  const ringC = 2 * Math.PI * 54;
  const examLabel = examDate.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

  async function handleBuy(id: string) {
    setBuying(id);
    try {
      await purchaseSubject(id);
      await refreshSubjects();
    } catch {
      /* the card remains locked; ignore */
    } finally {
      setBuying(null);
    }
  }

  return (
    <>
      <div className="exam-banner">
        <div className="countdown-block">
          <span className="countdown-label">Time to go</span>
          <div className="countdown-units">
            <div className="cd-unit"><span className="cd-num">{remaining.days}</span><span className="cd-lbl">Days</span></div>
            <span className="cd-sep">:</span>
            <div className="cd-unit"><span className="cd-num">{String(remaining.hours).padStart(2, "0")}</span><span className="cd-lbl">Hours</span></div>
            <span className="cd-sep">:</span>
            <div className="cd-unit"><span className="cd-num">{String(remaining.mins).padStart(2, "0")}</span><span className="cd-lbl">Mins</span></div>
            <span className="cd-sep">:</span>
            <div className="cd-unit"><span className="cd-num">{String(remaining.secs).padStart(2, "0")}</span><span className="cd-lbl">Secs</span></div>
          </div>
          <span className="countdown-date">
            {remaining.over ? "Exam day is here — all the best!" : `until ${examLabel}`}
          </span>
        </div>
        <div className="quote-block">
          <div className="quote-tag">Quote of the day</div>
          <p className="quote-text">&ldquo;{quote.text}&rdquo;</p>
          <p className="quote-author">— {quote.author}</p>
        </div>
      </div>

      <div className="card ai-guidance">
        <div className="card-title">Personalized AI Expert Guidance <span className="pill teal">Smart tip</span></div>
        <p className="ai-tip">{aiTip}</p>
      </div>

      <div className="card dash-overall">
        <div className="ring-wrap">
          <svg viewBox="0 0 120 120">
            <circle className="ring-bg" cx="60" cy="60" r="54" />
            <circle
              className="ring-fg"
              cx="60"
              cy="60"
              r="54"
              style={{ strokeDashoffset: ringC - (ringC * (overall?.pct ?? 0)) / 100 }}
            />
          </svg>
          <div className="ring-center">
            <span className="pct">{overall ? `${overall.pct}%` : "-"}</span>
            <span className="lbl">complete</span>
          </div>
        </div>
        <div className="ring-info">
          <h3>Overall mastery</h3>
          <p>
            {overall?.done ?? "-"} of {overall?.total ?? "-"} sub-topics mastered across your unlocked subjects.
            Tick topics off in the syllabus explorer as you cover them.
          </p>
          <div className="stat-grid" style={{ marginTop: 16 }}>
            <div className="stat"><div className="val" style={{ color: "var(--teal)" }}>{overall?.done ?? "-"}</div><div className="lbl">Mastered</div></div>
            <div className="stat"><div className="val">{overall ? overall.total - overall.done : "-"}</div><div className="lbl">Remaining</div></div>
            <div className="stat"><div className="val">{overall?.total ?? "-"}</div><div className="lbl">Total topics</div></div>
            <div className="stat"><div className="val" style={{ color: "var(--gold)" }}>{subjectsLoaded ? liveSubjects : "-"}</div><div className="lbl">Subjects unlocked</div></div>
          </div>
          <p className="reset-note">Mastery progress can be reset in Settings.</p>
        </div>
      </div>

      <div className="card">
        <div className="card-title">Subject-wise progress <span className="pill">{overall ? `${overall.pct}% overall` : "-"}</span></div>
        <p className="section-desc">
          Financial Reporting is included free. Every other subject is ₹1,299 — buy individually to unlock the full chapter-wise syllabus.
        </p>
        <div className="subject-grid">
          {subjects.map((s) => (
            <SubjectCard
              key={s.id}
              subject={s}
              progress={summary?.subjects.find((p) => p.subjectId === s.id)}
              buying={buying === s.id}
              onBuy={handleBuy}
            />
          ))}
        </div>
      </div>
    </>
  );
}
