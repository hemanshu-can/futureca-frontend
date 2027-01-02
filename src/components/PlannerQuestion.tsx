import { useState } from "react";
import type { PlannerPreferences, PlannerQuestion as Question } from "../types";
import { Choices, DAYS, timeOptions, tomorrow } from "./PlannerForm";

interface PlannerQuestionProps {
  question: Question;
  disabled: boolean;
  onAnswer: (answer: Partial<PlannerPreferences>) => void;
}

/** Answer options below the question the planner has just asked in the chat. */
export default function PlannerQuestion({ question, disabled, onAnswer }: PlannerQuestionProps) {
  const [examDate, setExamDate] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [days, setDays] = useState<number[]>([]);

  const confirm = (label: string, answer: Partial<PlannerPreferences>, ready = true) => (
    <button type="button" className="btn sm teal" disabled={disabled || !ready} onClick={() => onAnswer(answer)}>
      {label}
    </button>
  );

  function options() {
    switch (question.id) {
      // Only asked when the program has no upcoming exam date.
      case "examDate":
        return (
          <div className="planner-options">
            <input
              type="date"
              className="field-input planner-date"
              aria-label="First day of your exam"
              min={tomorrow()}
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
            />
            {confirm("Continue", { examDate }, !!examDate)}
          </div>
        );
      case "weekdayMinutes":
      case "weekendMinutes":
        return (
          <div className="planner-options">
            {timeOptions().map((o) => (
              <button
                key={o.value}
                type="button"
                className="btn sm"
                disabled={disabled}
                onClick={() => onAnswer({ [question.id]: o.value })}
              >
                {o.label}
              </button>
            ))}
          </div>
        );
      case "subjects":
      case "weakSubjects": {
        const optional = question.id === "weakSubjects";
        return (
          <>
            <Choices
              name="planner-question"
              multiple
              options={question.subjects.map((s) => ({ value: s.id, label: s.name }))}
              selected={picked}
              onChange={setPicked}
            />
            {confirm(
              optional && picked.length === 0 ? "None of these" : "Continue",
              { [question.id]: picked },
              optional || picked.length > 0
            )}
          </>
        );
      }
      case "daysOff":
        return (
          <>
            <Choices name="planner-question" multiple options={DAYS} selected={days} onChange={setDays} />
            {confirm(days.length === 0 ? "No days off" : "Continue", { daysOff: days })}
          </>
        );
    }
  }

  return (
    <div className="planner-answer" role="group" aria-label={question.text}>
      {options()}
    </div>
  );
}
