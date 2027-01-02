import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { errorMessage } from "../api/client";
import {
  answerPlannerQuestion,
  fetchPlanner,
  savePlannerPreferences,
  sendPlannerMessage,
  setPlannerFocus,
  startPlannerQuestions,
} from "../api/planner";
import { useProgress } from "../context/ProgressContext";
import { duration } from "../lib/format";
import PlannerFocus from "./PlannerFocus";
import PlannerForm from "./PlannerForm";
import PlannerQuestion from "./PlannerQuestion";
import type { PlannerDay, PlannerMessage, PlannerPreferences, PlannerState, PlannerStep, PlannerTask, PlannerView } from "../types";

const MAX_LENGTH = 1000;
const NEW_PROMPTS = ["How can you help me?"];
const PLAN_PROMPTS = ["What should I study today?", "What's next?", "Show this week"];

function dayLabel(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

const sameTopic = (a: PlannerTask, b: PlannerTask) => a.subjectId === b.subjectId && a.topicKey === b.topicKey;

interface DayTasksProps {
  title: string;
  day: PlannerDay;
  onTick: (task: PlannerTask) => void;
}

function DayTasks({ title, day, onTick }: DayTasksProps) {
  const left = day.tasks.filter((t) => !t.done).reduce((n, t) => n + t.minutes, 0);
  return (
    <section aria-label={title}>
      <div className="planner-day">
        <span>{title}</span>
        <span className="muted">{left > 0 ? `${duration(left)} left` : "All done"}</span>
      </div>
      <ul className="planner-tasks">
        {day.tasks.map((t, i) => {
          const name = t.topic ?? `Revise: ${t.chapter}`;
          return (
            <li key={`${t.subjectId}-${t.topicKey ?? t.chapter}-${i}`} className={t.done ? "done" : undefined}>
              {t.topicKey ? (
                <input
                  type="checkbox"
                  className="sub-check"
                  checked={t.done}
                  onChange={() => onTick(t)}
                  aria-label={name}
                />
              ) : (
                <span className="planner-revise" aria-hidden>
                  ↻
                </span>
              )}
              <div>
                <div className="planner-task-name">{name}</div>
                <div className="planner-task-info">
                  {t.subject} · {duration(t.minutes)} · {t.reason}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/**
 * Study planner page: the chatbot with today's and the next day's tasks.
 */
export default function PlannerChat() {
  const { summary, applyUpdate } = useProgress();
  const [status, setStatus] = useState<"loading" | "ready" | "off" | "failed">("loading");
  const [view, setView] = useState<PlannerView | null>(null);
  const [messages, setMessages] = useState<PlannerMessage[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const historyLoaded = useRef(false);
  // Only the newest request may update the task list.
  const request = useRef(0);

  const refresh = useCallback(async () => {
    const id = ++request.current;
    let state: PlannerState;
    try {
      state = await fetchPlanner();
    } catch {
      // A failed refresh keeps what is already shown.
      if (id === request.current) setStatus((s) => (s === "loading" ? "failed" : s));
      return;
    }
    if (id !== request.current) return;
    setStatus(state.enabled ? "ready" : "off");
    if (!state.enabled) return;
    setView({ setup: state.setup, focus: state.focus, question: state.question, plan: state.plan, today: state.today, next: state.next });
    if (!historyLoaded.current) {
      historyLoaded.current = true;
      setMessages(state.messages);
    }
  }, []);

  // Load at the start, and again whenever topics are ticked anywhere in the app
  // or the chat is opened (it may be a new day).
  const done = summary?.overall.done;
  useEffect(() => {
    void refresh();
  }, [refresh, done]);

  useEffect(() => {
    if (status === "ready") inputRef.current?.focus();
  }, [status]);

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: "end" });
  }, [status, messages, sending]);

  useEffect(() => {
    if (formOpen) formRef.current?.scrollIntoView?.({ block: "start" });
  }, [formOpen]);

  async function send(message: string) {
    const content = message.trim();
    if (!content || sending) return;
    const mine: PlannerMessage = { role: "user", content, at: new Date().toISOString() };
    setError("");
    setText("");
    setSending(true);
    setMessages((prev) => [...prev, mine]);
    try {
      const { reply, showForm, ...next } = await sendPlannerMessage(content);
      request.current++;
      setMessages((prev) => [...prev, reply]);
      setView(next);
      if (showForm) setFormOpen(true);
    } catch (err) {
      // Put the message back so it can be sent again.
      setMessages((prev) => prev.filter((m) => m !== mine));
      setText((current) => current || content);
      setError(errorMessage(err, "The study planner could not answer. Please try again."));
    } finally {
      setSending(false);
    }
  }

  /** Start the questions or answer one; the server replies without the AI. */
  async function step(run: () => Promise<PlannerStep>) {
    if (sending) return;
    setError("");
    setSending(true);
    try {
      const { messages: added, ...next } = await run();
      request.current++;
      setMessages((prev) => [...prev, ...added]);
      setView(next);
    } catch (err) {
      setError(errorMessage(err, "Could not save your answer. Please try again."));
    } finally {
      setSending(false);
    }
  }

  async function savePreferences(preferences: PlannerPreferences) {
    const { reply, showForm: _showForm, ...next } = await savePlannerPreferences(preferences);
    request.current++;
    setMessages((prev) => [...prev, reply]);
    setView(next);
    setFormOpen(false);
  }

  async function tick(task: PlannerTask) {
    if (!task.topicKey) return;
    const mark = (value: boolean) => {
      const update = (day: PlannerDay): PlannerDay => ({
        ...day,
        tasks: day.tasks.map((t) => (sameTopic(t, task) ? { ...t, done: value } : t)),
      });
      setView((v) => v && { ...v, today: update(v.today), next: v.next && update(v.next) });
    };
    setError("");
    mark(!task.done);
    try {
      await applyUpdate(task.subjectId, task.done ? { remove: [task.topicKey] } : { add: [task.topicKey] });
    } catch (err) {
      mark(task.done);
      setError(errorMessage(err, "Could not save your progress. Please try again."));
    }
  }

  function onInputKey(e: KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void send(text);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void send(text);
  }

  if (status !== "ready" || !view) {
    if (status === "off") return <div className="empty-state">The AI study planner isn't available right now.</div>;
    if (status === "failed") {
      return (
        <div className="empty-state" role="alert">
          <p>Could not load the study planner.</p>
          <button
            type="button"
            className="btn sm"
            onClick={() => {
              setStatus("loading");
              void refresh();
            }}
          >
            Try again
          </button>
        </div>
      );
    }
    return (
      <div className="loading">
        <div className="spinner" />
      </div>
    );
  }
  const { setup, focus, question, plan, today, next } = view;

  return (
    <div className={`planner-page${plan ? " has-plan" : ""}`} role="region" aria-label="Study planner">
      {plan && (
        <div className="planner-head muted">
          {plan.daysLeft} days to your exam on {dayLabel(plan.examDate)}
        </div>
      )}

      {plan && (
        <div className="planner-plan">
          {focus && (
            <PlannerFocus
              focus={focus}
              disabled={sending}
              onSelect={(subjectId) => step(() => setPlannerFocus(subjectId))}
            />
          )}
          {today.tasks.length > 0 ? (
            <DayTasks title="Today" day={today} onTick={tick} />
          ) : (
            <p className="muted">Nothing planned for today.</p>
          )}
          {next && <DayTasks title={`Next: ${dayLabel(next.date)}`} day={next} onTick={tick} />}
          {plan.deferredTopics > 0 && (
            <p className="planner-warning">
              {plan.deferredTopics} lower-priority topics don't fit before your exam. Ask me how to make room.
            </p>
          )}
        </div>
      )}

      <div className="planner-messages" role="log" aria-live="polite">
        {messages.length === 0 && (
          <div className="planner-msg assistant">
            {plan
              ? "Your tasks are listed above. Ask me what to study today, what comes next, or to change your plan."
              : "Hi! I can build your study plan around your exam date, study hours and weak areas, and tell you what to study each day. Choose 'Create my study plan' to start."}
          </div>
        )}
        {messages.map((m, i) => (
          <div key={`${m.at}-${i}`} className={`planner-msg ${m.role}`}>
            {m.content}
          </div>
        ))}
        {sending && <div className="planner-msg assistant muted">Thinking…</div>}
        {question && !sending && (
          <PlannerQuestion
            key={question.id}
            question={question}
            disabled={sending}
            onAnswer={(answer) => void step(() => answerPlannerQuestion(answer))}
          />
        )}
        {formOpen && setup.preferences && (
          <div ref={formRef}>
            <PlannerForm
              subjects={setup.subjects}
              saved={setup.preferences}
              onSave={savePreferences}
              onCancel={() => setFormOpen(false)}
            />
          </div>
        )}
        <div ref={endRef} />
      </div>

      <div className="planner-foot">
        {error && (
          <p className="settings-note error" role="alert">
            {error}
          </p>
        )}
        <div className="planner-prompts">
          {!formOpen && !question && (
            <button
              type="button"
              className="btn sm"
              disabled={sending}
              onClick={() => (plan ? setFormOpen(true) : void step(startPlannerQuestions))}
            >
              {plan ? "Edit my plan" : "Create my study plan"}
            </button>
          )}
          {(question ? [] : plan ? PLAN_PROMPTS : NEW_PROMPTS).map((p) => (
            <button key={p} type="button" className="btn sm" disabled={sending} onClick={() => void send(p)}>
              {p}
            </button>
          ))}
        </div>
        <form className="planner-form" onSubmit={onSubmit}>
          <textarea
            ref={inputRef}
            className="field-input"
            rows={1}
            value={text}
            maxLength={MAX_LENGTH}
            placeholder={question ? "Pick an option above or type your answer" : "Ask about your study plan"}
            aria-label="Message to the study planner"
            onChange={(e) => setText(e.target.value)}
            onKeyDown={onInputKey}
          />
          <button type="submit" className="btn sm teal" disabled={sending || !text.trim()}>
            Send
          </button>
        </form>
        <p className="planner-notice">
          AI can make mistakes, and marks are estimates. Check important information and don't share personal details.
        </p>
      </div>
    </div>
  );
}
