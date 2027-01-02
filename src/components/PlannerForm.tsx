import { useState, type FormEvent } from "react";
import { errorMessage } from "../api/client";
import { duration } from "../lib/format";
import type { PlannerPreferences } from "../types";

const STUDY_MINUTES = [60, 120, 180, 240, 360, 480, 600];
export const DAYS = [
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
  { value: 0, label: "Sun" },
];

/** Tomorrow in India, where the server decides what "today" is. */
export function tomorrow(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(Date.now() + 86_400_000));
}

interface Option<T> {
  value: T;
  label: string;
}

interface ChoicesProps<T> {
  /** Left out where the question is already shown in the chat. */
  legend?: string;
  name: string;
  options: Option<T>[];
  selected: T[];
  multiple?: boolean;
  onChange: (selected: T[]) => void;
}

/** One question: pick one option, or several with `multiple`. */
export function Choices<T extends string | number>({ legend, name, options, selected, multiple, onChange }: ChoicesProps<T>) {
  return (
    <fieldset className="planner-question">
      {legend && <legend>{legend}</legend>}
      <div className="planner-options">
        {options.map((o) => {
          const checked = selected.includes(o.value);
          const toggled = checked ? selected.filter((v) => v !== o.value) : [...selected, o.value];
          return (
            <label key={o.value} className="planner-option">
              <input
                type={multiple ? "checkbox" : "radio"}
                name={name}
                checked={checked}
                onChange={() => onChange(multiple ? toggled : [o.value])}
              />
              <span>{o.label}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Study time options, including a saved value that is not a standard one. */
export function timeOptions(saved?: number): Option<number>[] {
  const values = new Set([...STUDY_MINUTES, ...(saved === undefined ? [] : [saved])]);
  return [...values].sort((a, b) => a - b).map((value) => ({ value, label: duration(value) }));
}

interface PlannerFormProps {
  subjects: { id: string; name: string }[];
  saved: PlannerPreferences;
  onSave: (preferences: PlannerPreferences) => Promise<void>;
  onCancel: () => void;
}

/** All details of an existing study plan, to change them in one go. */
export default function PlannerForm({ subjects: available, saved, onSave, onCancel }: PlannerFormProps) {
  const [weekday, setWeekday] = useState(saved.weekdayMinutes);
  const [weekend, setWeekend] = useState(saved.weekendMinutes);
  const [subjects, setSubjects] = useState(saved.subjects);
  const [weakSubjects, setWeakSubjects] = useState(saved.weakSubjects);
  const [daysOff, setDaysOff] = useState(saved.daysOff);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const subjectOptions = available.map((s) => ({ value: s.id, label: s.name }));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (saving) return;
    if (subjects.length === 0) return setError("Choose at least one subject.");
    setError("");
    setSaving(true);
    try {
      await onSave({
        weekdayMinutes: weekday,
        weekendMinutes: weekend,
        subjects,
        weakSubjects: weakSubjects.filter((s) => subjects.includes(s)),
        daysOff,
      });
    } catch (err) {
      setError(errorMessage(err, "Could not save your study plan. Please try again."));
      setSaving(false);
    }
  }

  return (
    <form className="planner-setup" aria-label="Study plan details" noValidate onSubmit={onSubmit}>
      <Choices
        legend="Which subjects do you want to plan?"
        name="planner-subjects"
        multiple
        options={subjectOptions}
        selected={subjects}
        onChange={setSubjects}
      />
      <Choices
        legend="Study time per day, Monday to Friday"
        name="planner-weekday"
        options={timeOptions(saved.weekdayMinutes)}
        selected={[weekday]}
        onChange={([v]) => setWeekday(v)}
      />
      <Choices
        legend="Study time per day, Saturday and Sunday"
        name="planner-weekend"
        options={timeOptions(saved.weekendMinutes)}
        selected={[weekend]}
        onChange={([v]) => setWeekend(v)}
      />
      {subjects.length > 0 && (
        <Choices
          legend="Which of these are you weak in? (optional)"
          name="planner-weak"
          multiple
          options={subjectOptions.filter((o) => subjects.includes(o.value))}
          selected={weakSubjects}
          onChange={setWeakSubjects}
        />
      )}
      <Choices
        legend="Weekly days off (optional)"
        name="planner-days-off"
        multiple
        options={DAYS}
        selected={daysOff}
        onChange={setDaysOff}
      />
      {error && (
        <p className="settings-note error" role="alert">
          {error}
        </p>
      )}
      <div className="planner-setup-actions">
        <button type="submit" className="btn sm teal" disabled={saving}>
          {saving ? "Saving…" : "Update my plan"}
        </button>
        <button type="button" className="btn sm" disabled={saving} onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
