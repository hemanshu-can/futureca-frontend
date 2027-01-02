import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { BrowserRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import App from "../App";
import { AuthProvider } from "../context/AuthContext";
import { FakeApi } from "./fakeApi";

let server: FakeApi;

function openApp() {
  window.history.replaceState(null, "", "/");
  render(
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  );
}

async function openChat() {
  openApp();
  fireEvent.click(await screen.findByRole("link", { name: /^AI Study Planner/ }));
  return within(await screen.findByRole("region", { name: "Study planner" }));
}

const overall = () => document.querySelector(".ring-center .pct")?.textContent;
const posts = () => server.requests.filter((r) => r.route === "POST /planner/chat");

beforeEach(() => {
  server = new FakeApi();
  server.plannerEnabled = true;
  server.install();
});

afterEach(cleanup);

describe("study planner", () => {
  it("is only on its own page", async () => {
    openApp();
    await waitFor(() => expect(overall()).toBe("13%"));
    expect(screen.queryByRole("button", { name: "Study planner" })).toBeNull();
    expect(server.requests.some((r) => r.route === "GET /planner")).toBe(false);
  });

  it("greets a new student and shows the plan once it is made", async () => {
    const chat = await openChat();
    chat.getByText(/I can build your study plan/);
    expect(chat.queryByRole("region", { name: "Today" })).toBeNull();

    fireEvent.click(chat.getByRole("button", { name: "How can you help me?" }));
    // Shown as text: the reply contains markup that must not be rendered.
    await chat.findByText("<b>Re:</b> How can you help me?");
    chat.getByRole("region", { name: "Today" });
    chat.getByRole("button", { name: "What's next?" });
  });

  it("opens with today and next without asking the AI", async () => {
    server.hasPlan = true;
    const chat = await openChat();
    within(chat.getByRole("region", { name: "Today" })).getByText("Revise: Chapter A");
    within(chat.getByRole("region", { name: /^Next: Tue/ })).getByText("Plan 1::2::y");
    chat.getByText(/3 lower-priority topics/);
    chat.getByText(/AI can make mistakes/);
    expect(posts()).toHaveLength(0);
  });

  it("ticks a task and updates the dashboard", async () => {
    server.hasPlan = true;
    const chat = await openChat();
    const box = chat.getByRole<HTMLInputElement>("checkbox", { name: "Plan 1::2::x" });
    fireEvent.click(box);
    expect(box.checked).toBe(true);
    await waitFor(() => expect(server.saves().map((r) => r.body)).toEqual([{ add: ["1::2::x"] }]));
    await waitFor(() => expect(box.checked).toBe(true));
    fireEvent.click(screen.getByRole("link", { name: "Dashboard" }));
    await waitFor(() => expect(overall()).toBe("25%"));
  });

  it("undoes a tick that could not be saved", async () => {
    server.hasPlan = true;
    server.failing.add("PUT /progress/fr");
    const chat = await openChat();
    const box = chat.getByRole<HTMLInputElement>("checkbox", { name: "Plan 1::2::x" });
    fireEvent.click(box);
    await chat.findByText("Server says no");
    expect(box.checked).toBe(false);
  });

  it("keeps the message when sending fails, so it can be sent again", async () => {
    server.failing.add("POST /planner/chat");
    const chat = await openChat();
    const input = chat.getByRole<HTMLTextAreaElement>("textbox");
    fireEvent.change(input, { target: { value: "My exam is in May" } });
    fireEvent.keyDown(input, { key: "Enter" });
    await chat.findByText("Server says no");
    expect(input.value).toBe("My exam is in May");

    server.failing.clear();
    fireEvent.click(chat.getByRole("button", { name: "Send" }));
    await chat.findByText("<b>Re:</b> My exam is in May");
    expect(input.value).toBe("");
  });

  it("opens as a full page from the sidebar", async () => {
    const chat = await openChat();
    screen.getByRole("heading", { name: "AI Study Planner" });
    screen.getByRole("link", { name: /^AI Study Planner\s*NEW$/ });

    fireEvent.click(chat.getByRole("button", { name: "How can you help me?" }));
    await chat.findByText("<b>Re:</b> How can you help me?");
    chat.getByRole("region", { name: "Today" });
  });

  it("asks for the plan details one by one in the chat", async () => {
    const chat = await openChat();
    fireEvent.click(chat.getByRole("button", { name: "Create my study plan" }));
    const asked = async (id: string) => {
      const group = within(await chat.findByRole("group", { name: `Ask ${id}?` }));
      expect(document.querySelectorAll(".planner-answer")).toHaveLength(1);
      return group;
    };
    const click = (group: Awaited<ReturnType<typeof asked>>, name: string, role = "button") =>
      fireEvent.click(group.getByRole(role, { name }));

    // The exam date comes from the program and is not asked.
    let q = await asked("subjects");
    expect(chat.queryByRole("button", { name: "Create my study plan" })).toBeNull();
    expect(q.getByRole<HTMLButtonElement>("button", { name: "Continue" }).disabled).toBe(true);
    click(q, "Reporting", "checkbox");
    click(q, "Finance", "checkbox");
    server.failing.add("POST /planner/answers");
    click(q, "Continue");
    await chat.findByText("Server says no");
    server.failing.clear();

    // The question is still there after a failure.
    q = await asked("subjects");
    click(q, "Reporting", "checkbox");
    click(q, "Continue");
    click(await asked("weekdayMinutes"), "2h");
    click(await asked("weekendMinutes"), "4h");
    click(await asked("weakSubjects"), "None of these");
    q = await asked("daysOff");
    click(q, "Sun", "checkbox");
    click(q, "Continue");

    await chat.findByText("Your plan is ready.");
    expect(document.querySelector(".planner-answer")).toBeNull();
    chat.getByRole("region", { name: "Today" });
    expect(posts()).toHaveLength(0);
    expect(server.answers).toEqual({
      subjects: ["fr"], weekdayMinutes: 120, weekendMinutes: 240, weakSubjects: [], daysOff: [0],
    });
  });

  it("takes the exam from the program, with a fallback when it cannot be loaded", async () => {
    openApp();
    await screen.findByText("until 4 November 2031");

    cleanup();
    server.failing.add("GET /programs/current");
    openApp();
    await screen.findByText("until 3 May 2027");
  });

  it("asks for the exam date only when the program has none", async () => {
    server.examKnown = false;
    server.answers = {};
    const chat = await openChat();
    const q = within(chat.getByRole("group", { name: "Ask examDate?" }));
    fireEvent.change(q.getByLabelText("First day of your exam"), { target: { value: "2031-11-04" } });
    fireEvent.click(q.getByRole("button", { name: "Continue" }));
    await chat.findByRole("group", { name: "Ask subjects?" });
    expect(server.answers).toEqual({ examDate: "2031-11-04" });
  });

  it("continues with the open question after a reload", async () => {
    server.answers = { examDate: "2027-09-02", subjects: ["fr"] };
    const chat = await openChat();
    chat.getByRole("group", { name: "Ask weekdayMinutes?" });
  });

  it("edits a saved plan, keeping unusual study times", async () => {
    server.hasPlan = true;
    server.preferences = {
      examDate: "2027-09-02", weekdayMinutes: 90, weekendMinutes: 120, subjects: ["fr"], weakSubjects: [], daysOff: [],
    };
    const chat = await openChat();
    fireEvent.click(chat.getByRole("button", { name: "Edit my plan" }));
    const form = within(chat.getByRole("form"));
    expect(form.getByRole<HTMLInputElement>("radio", { name: "1h 30m" }).checked).toBe(true);
    expect(form.queryByText(/exam/i)).toBeNull();
    fireEvent.click(form.getByRole("button", { name: "Update my plan" }));
    await chat.findByText("Your plan is ready.");
    expect(server.saves().pop()?.body).toEqual({
      weekdayMinutes: 90, weekendMinutes: 120, subjects: ["fr"], weakSubjects: [], daysOff: [],
    });
  });

  it("asks for today's focus until it is answered, and lets it be changed", async () => {
    const question = { name: "Which subject do you want to focus on today?" };
    let chat = await openChat();
    expect(chat.queryByRole("group", question)).toBeNull();

    cleanup();
    server.hasPlan = true;
    chat = await openChat();
    const pick = (name: string) =>
      fireEvent.click(within(chat.getByRole("group", question)).getByRole("button", { name }));
    server.failing.add("PUT /planner/focus");
    pick("Finance");
    await chat.findByText("Server says no");
    chat.getByRole("group", question);

    server.failing.clear();
    pick("Finance");
    await chat.findByText("Today's focus: Finance");
    await chat.findByText("Focus set: afm");
    expect(chat.queryByRole("group", question)).toBeNull();

    fireEvent.click(chat.getByRole("button", { name: "Change focus" }));
    pick("Follow my plan");
    await chat.findByText("Following your plan today");
    expect(posts()).toHaveLength(0);
  });

  it("opens the form when the AI asks for it", async () => {
    server.hasPlan = true;
    server.showForm = true;
    server.preferences = {
      examDate: "2027-09-02", weekdayMinutes: 90, weekendMinutes: 120, subjects: ["fr"], weakSubjects: [], daysOff: [],
    };
    const chat = await openChat();
    const input = chat.getByRole("textbox");
    fireEvent.change(input, { target: { value: "Redo my plan" } });
    fireEvent.keyDown(input, { key: "Enter" });
    await chat.findByRole("form");
  });

  it("explains on the page when the planner is off or fails to load", async () => {
    server.failing.add("GET /planner");
    openApp();
    fireEvent.click(await screen.findByRole("link", { name: /^AI Study Planner\s*NEW$/ }));
    const retry = await screen.findByRole("button", { name: "Try again" });

    server.failing.clear();
    server.plannerEnabled = false;
    fireEvent.click(retry);
    await screen.findByText(/isn't available right now/);
  });
});
