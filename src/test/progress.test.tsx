import { StrictMode } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { BrowserRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App";
import { AuthProvider } from "../context/AuthContext";
import { FakeApi } from "./fakeApi";

let server: FakeApi;

function open(path: string) {
  window.history.replaceState(null, "", path);
  return render(
    <StrictMode>
      <BrowserRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </BrowserRouter>
    </StrictMode>
  );
}

const text = (selector: string) => document.querySelector(selector)?.textContent ?? "";
const sidebar = (subject: string) => screen.getByText(`nav-${subject}`).closest("a")?.textContent ?? "";
const topic = (index: number) => document.querySelectorAll<HTMLElement>(".sub-item")[index];
const isTicked = (index: number) => topic(index).classList.contains("done");

async function openSubject() {
  open("/subject/fr");
  fireEvent.click(await screen.findByText("Expand all"));
  await waitFor(() => expect(sidebar("fr")).toContain("25%"));
}

beforeEach(() => {
  server = new FakeApi();
  server.install();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("dashboard", () => {
  it("shows a placeholder, then totals that match the sidebar", async () => {
    open("/");
    await waitFor(() => expect(text(".ring-center .pct")).toBe("-"));
    await waitFor(() => expect(text(".ring-center .pct")).toBe("13%"));
    await waitFor(() => expect(sidebar("fr")).toContain("25%"));
    expect(text(".subject-grid")).toContain("25%");
    expect(server.requests.some((r) => r.route.startsWith("GET /subjects/"))).toBe(false);
  });

  it("picks up progress from another device when the window regains focus", async () => {
    open("/");
    await waitFor(() => expect(text(".ring-center .pct")).toBe("13%"));
    server.mastered.fr.add("1::2::x");
    fireEvent.focus(window);
    await waitFor(() => expect(text(".ring-center .pct")).toBe("25%"));
  });
});

describe("ticking topics", () => {
  it("shows the tick at once and saves it under the stable key", async () => {
    await openSubject();
    fireEvent.click(topic(0));
    expect(isTicked(0)).toBe(true);
    await waitFor(() => expect(sidebar("fr")).toContain("50%"));
    expect(server.saves().map((r) => r.body)).toEqual([{ add: ["1::2::x"] }]);
  });

  it("keeps the last click when the first save is slow", async () => {
    await openSubject();
    server.putDelays = [50, 1];
    fireEvent.click(topic(0));
    fireEvent.click(topic(0));
    await waitFor(() => expect(server.saves()).toHaveLength(2));
    await waitFor(() => expect(server.mastered.fr.has("1::2::x")).toBe(false));
    expect(isTicked(0)).toBe(false);
  });

  it("undoes the tick and explains when saving fails", async () => {
    await openSubject();
    server.failing.add("PUT /progress/fr");
    fireEvent.click(topic(0));
    expect(isTicked(0)).toBe(true);
    await screen.findByText("Server says no");
    expect(isTicked(0)).toBe(false);
  });

  it("marks and clears a chapter in one request each", async () => {
    await openSubject();
    fireEvent.click(screen.getAllByText("Chapter B")[0]);
    fireEvent.click(screen.getByText("Mark all done"));
    await waitFor(() => expect(sidebar("fr")).toContain("100%"));
    fireEvent.click(screen.getByText("Clear chapter"));
    await waitFor(() => expect(sidebar("fr")).toContain("25%"));
    const keys = ["1::2::x", "1::2::y", "1::2::z"];
    expect(server.saves().map((r) => r.body)).toEqual([{ add: keys }, { remove: keys }]);
  });
});

describe("resetting progress", () => {
  beforeEach(() => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
  });

  it("clears it on the server and in the sidebar", async () => {
    open("/settings");
    await waitFor(() => expect(sidebar("fr")).toContain("25%"));
    fireEvent.click(screen.getByText("Reset progress"));
    await screen.findByText("Mastery progress reset.");
    expect(sidebar("fr")).toContain("0%");
    expect(sidebar("fr")).not.toContain("25%");
  });

  it("shows an error and keeps progress when it fails", async () => {
    open("/settings");
    await waitFor(() => expect(sidebar("fr")).toContain("25%"));
    server.failing.add("DELETE /progress");
    fireEvent.click(screen.getByText("Reset progress"));
    await screen.findByText("Server says no");
    expect(sidebar("fr")).toContain("25%");
  });
});
