import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ATTEMPT,
  CONTACT_LINKS,
  DEMO_CHAPTER,
  DEMO_PLAN,
  DEMO_QUESTION,
  FAQ,
  FINAL_PAPERS,
  SOCIAL_LINKS,
  TOTAL_CHAPTERS,
  TOTAL_TOPICS,
  UPCOMING_PROGRAMS,
  topicCount,
  type FinalPaper,
} from "../lib/landing";
import "../styles/landing.css";

const DAY_MS = 86_400_000;

/** Whole days until midnight in India on the given date. */
function daysUntil(date: string): number {
  return Math.ceil((Date.parse(`${date}T00:00:00+05:30`) - Date.now()) / DAY_MS);
}

function Brand() {
  return (
    <span className="lp-brand">
      <span className="brand-mark">CA</span>
      Future CA
    </span>
  );
}

/** One square per topic, grouped by chapter: earlier chapters are mostly done. */
function PaperRow({ paper }: { paper: FinalPaper }) {
  const done = Math.round(topicCount(paper) * paper.sample);
  let index = 0;
  return (
    <div className="lp-paper" style={{ color: paper.color }}>
      <div className="lp-paper-head">
        <span>{paper.short}</span>
        <span>{topicCount(paper)} topics</span>
      </div>
      <div className="lp-cells">
        {paper.chapters.map((topics, chapter) => (
          <span className="lp-chapter" key={chapter}>
            {Array.from({ length: topics }, (_, topic) => (
              <i key={topic} className={index++ < done ? "on" : ""} />
            ))}
          </span>
        ))}
      </div>
    </div>
  );
}

function TickDemo() {
  const [done, setDone] = useState<Set<number>>(new Set([0, 1, 2]));
  const total = DEMO_CHAPTER.topics.length;
  const pct = Math.round((done.size / total) * 100);

  function toggle(index: number) {
    const next = new Set(done);
    if (!next.delete(index)) next.add(index);
    setDone(next);
  }

  return (
    <div className="lp-demo">
      <div className="lp-demo-head">
        <h4>{DEMO_CHAPTER.name}</h4>
        <span>About {DEMO_CHAPTER.marks} marks</span>
      </div>
      <div className="lp-progress">
        <div className="bar-track">
          <div className="bar-fill" style={{ width: `${pct}%` }} />
        </div>
        <output aria-label="Chapter progress">{pct}%</output>
      </div>
      {DEMO_CHAPTER.topics.map((topic, i) => (
        <label className="lp-topic" key={topic}>
          <input type="checkbox" checked={done.has(i)} onChange={() => toggle(i)} />
          <span>{topic}</span>
        </label>
      ))}
    </div>
  );
}

function PlanDemo() {
  return (
    <div className="lp-demo">
      <div className="lp-demo-head">
        <h4>Today, 3 hours</h4>
        <span>Example plan</span>
      </div>
      <p className="lp-chat">I'm weak in Direct Tax and I take Sundays off.</p>
      <ul className="lp-tasks">
        {DEMO_PLAN.map((task) => (
          <li key={task.topic} style={{ borderColor: task.color }}>
            <div>
              <strong>{task.topic}</strong>
              <span>{task.kind}: {task.source}</span>
            </div>
            <time>{task.time}</time>
          </li>
        ))}
      </ul>
    </div>
  );
}

function QuestionDemo() {
  const [picked, setPicked] = useState<string | null>(null);

  function state(label: string): string {
    if (!picked) return "";
    if (label === DEMO_QUESTION.answer) return "right";
    return label === picked ? "wrong" : "";
  }

  return (
    <div className="lp-demo">
      <div className="lp-demo-head">
        <h4>Indirect Tax Laws, September 2025</h4>
        <span>2 marks</span>
      </div>
      <p>{DEMO_QUESTION.text}</p>
      <div className="lp-options">
        {DEMO_QUESTION.options.map((o) => (
          <button
            type="button"
            key={o.label}
            className={state(o.label)}
            aria-pressed={picked === o.label}
            onClick={() => setPicked(o.label)}
          >
            <b>{o.label}</b>
            {o.text}
          </button>
        ))}
      </div>
      <p className="lp-verdict" role="status">
        {!picked
          ? "Pick an answer to check it."
          : picked === DEMO_QUESTION.answer
            ? "Correct."
            : `Not this one. The answer is ${DEMO_QUESTION.answer}.`}
      </p>
    </div>
  );
}

const FEATURES = [
  {
    title: "Know exactly how much is left",
    text: "Every chapter is broken into topics, with its approximate marks. Tick a topic when you finish it and your progress updates by chapter, by paper and overall. Try it on this chapter.",
    demo: <TickDemo />,
  },
  {
    title: "Sit down already knowing what to study",
    text: "Tell the AI study planner your hours, weak subjects and days off. It spreads the remaining topics up to your exam, gives weightage its due, sets aside time for revision and adjusts when your day changes.",
    demo: <PlanDemo />,
  },
  {
    title: "Practise on the questions ICAI asked",
    text: "30 CA Final question papers, from May 2025 to November 2026, are laid out to read on any screen. Work through them paper by paper, then reveal the MCQ answers where they are available.",
    demo: <QuestionDemo />,
  },
];

function AttemptSection() {
  if (daysUntil(ATTEMPT.lastDay) < 0) return null;
  const days = daysUntil(ATTEMPT.firstDay);
  return (
    <section className="lp-band lp-attempt" id="exam-dates">
      <div className="lp-wrap">
        <div className="lp-attempt-head">
          <h2>CA Final, {ATTEMPT.label}</h2>
          {days > 0 && (
            <p>
              <strong>{days}</strong> {days === 1 ? "day" : "days"} to the first paper
            </p>
          )}
        </div>
        <ol className="lp-steps">
          {ATTEMPT.steps.map((s) => (
            <li key={s.what} className={s.exam ? "exam" : ""}>
              <strong>{s.when}</strong>
              <span>{s.what}</span>
              {s.note && <small>{s.note}</small>}
            </li>
          ))}
        </ol>
        <p className="lp-small">
          Dates from <a href={ATTEMPT.source} target="_blank" rel="noreferrer">ICAI's announcement</a>. Always
          confirm them on icai.org before you apply.
        </p>
      </div>
    </section>
  );
}

/** Public home page, shown at "/" to visitors who are not signed in. */
export default function Landing() {
  return (
    <div className="landing">
      <header className="lp-nav">
        <div className="lp-wrap">
          <Brand />
          <nav aria-label="Page sections">
            <a href="#programs">Programs</a>
            <a href="#features">Features</a>
            <a href="#questions">Questions</a>
          </nav>
          <Link className="lp-btn" to="/login">Sign in</Link>
        </div>
      </header>

      <main>
        <section className="lp-hero">
          <div className="lp-wrap">
            <div className="lp-hero-text">
              <h1>See your whole CA syllabus. Then finish it.</h1>
              <p>
                Future CA breaks every paper into topics you can tick off, plans what to study each day, and
                keeps past question papers in the same place.
              </p>
              <div className="lp-actions">
                <Link className="lp-btn lp-primary" to="/login">Start free</Link>
                <a className="lp-btn" href="#programs">See the programs</a>
              </div>
              <p className="lp-small">CA Final is open now. Financial Reporting is free.</p>
            </div>
            <figure className="lp-map">
              <div aria-hidden="true">
                {FINAL_PAPERS.map((p) => <PaperRow key={p.name} paper={p} />)}
              </div>
              <figcaption>
                CA Final: {TOTAL_TOPICS} topics in {TOTAL_CHAPTERS} chapters, one square each. Progress shown is an
                example.
              </figcaption>
            </figure>
          </div>
        </section>

        <section className="lp-band lp-tint" id="programs">
          <div className="lp-wrap">
            <h2>One place, from Foundation to Final</h2>
            <div className="lp-programs">
              <article className="lp-final">
                <div className="lp-program-head">
                  <h3>CA Final</h3>
                  <span className="lp-status open">Open now</span>
                </div>
                <p>All six papers of both groups, with syllabus tracking, study planner and past papers.</p>
                <ol>
                  {FINAL_PAPERS.map((p) => (
                    <li key={p.name}>
                      <i style={{ background: p.color }} />
                      <span>{p.name}</span>
                      <small>{p.chapters.length} chapters</small>
                    </li>
                  ))}
                </ol>
                <Link className="lp-btn lp-primary" to="/login">Start CA Final</Link>
              </article>
              {UPCOMING_PROGRAMS.map((program) => (
                <article key={program.name}>
                  <div className="lp-program-head">
                    <h3>{program.name}</h3>
                    <span className="lp-status">Coming soon</span>
                  </div>
                  <p>{program.summary}</p>
                  <ol>
                    {program.papers.map((paper) => (
                      <li key={paper}><span>{paper}</span></li>
                    ))}
                  </ol>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="lp-band" id="features">
          <div className="lp-wrap">
            {FEATURES.map((f) => (
              <div className="lp-feature" key={f.title}>
                <div>
                  <h2>{f.title}</h2>
                  <p>{f.text}</p>
                </div>
                {f.demo}
              </div>
            ))}
          </div>
        </section>

        <AttemptSection />

        <section className="lp-band" id="questions">
          <div className="lp-wrap lp-faq">
            <h2>Questions students ask first</h2>
            <div>
              {FAQ.map((item, i) => (
                <details key={item.q} open={i === 0}>
                  <summary>{item.q}</summary>
                  <p>{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="lp-close">
          <div className="lp-wrap">
            <h2>Tick off your first topic today</h2>
            <Link className="lp-btn" to="/login">Start free</Link>
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <div className="lp-wrap">
          <div>
            <Brand />
            <p>
              An independent study tool for CA students. Not affiliated with or endorsed by the Institute of
              Chartered Accountants of India (ICAI).
            </p>
          </div>
          <nav aria-label="Footer">
            <a href="#programs">Programs</a>
            <a href="#features">Features</a>
            <a href="#questions">Questions</a>
            <Link to="/login">Sign in</Link>
          </nav>
          {[CONTACT_LINKS, SOCIAL_LINKS].map((links, i) =>
            links.length > 0 && (
              <nav key={i} aria-label={i === 0 ? "Contact" : "Social media"}>
                {links.map((l) => <a key={l.href} href={l.href}>{l.label}</a>)}
              </nav>
            )
          )}
          <p className="lp-copy">© {new Date().getFullYear()} Future CA</p>
        </div>
      </footer>
    </div>
  );
}
