import { useState } from "react";
import type { PlannerFocus as Focus } from "../types";

interface PlannerFocusProps {
  focus: Focus;
  disabled: boolean;
  /** A subject id, or "" to follow the plan. */
  onSelect: (subjectId: string) => Promise<void>;
}

/** Asks once a day which subject to focus on; the answer can be changed later. */
export default function PlannerFocus({ focus, disabled, onSelect }: PlannerFocusProps) {
  const [changing, setChanging] = useState(false);
  const chosen = focus.subjects.find((s) => s.id === focus.selected);

  if (focus.selected !== null && !changing) {
    return (
      <div className="planner-focus planner-focus-set">
        <span>{chosen ? `Today's focus: ${chosen.name}` : "Following your plan today"}</span>
        <button type="button" className="btn sm" disabled={disabled} onClick={() => setChanging(true)}>
          Change focus
        </button>
      </div>
    );
  }

  const option = (id: string, label: string) => (
    <button
      key={id}
      type="button"
      className="btn sm"
      disabled={disabled}
      aria-pressed={focus.selected === id}
      onClick={() => void onSelect(id).then(() => setChanging(false))}
    >
      {label}
    </button>
  );
  const text = "Which subject do you want to focus on today?";
  return (
    <div className="planner-focus" role="group" aria-label={text}>
      <div className="planner-focus-text">{text}</div>
      <div className="planner-options">
        {focus.subjects.map((s) => option(s.id, s.name))}
        {option("", "Follow my plan")}
      </div>
    </div>
  );
}
