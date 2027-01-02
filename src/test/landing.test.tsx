import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { BrowserRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import App from "../App";
import { AuthProvider } from "../context/AuthContext";
import { setSessionHint } from "../lib/sessionHint";
import { FakeApi } from "./fakeApi";

const HEADLINE = /See your whole CA syllabus/;
let server: FakeApi;

function open(path: string) {
  window.history.replaceState(null, "", path);
  return render(
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  );
}

beforeEach(() => {
  setSessionHint(false);
  server = new FakeApi();
  server.install();
});

afterEach(cleanup);

describe("landing page", () => {
  it("greets visitors at once and stays when they are not signed in", async () => {
    server.failing.add("GET /auth/me");
    open("/");
    screen.getByText(HEADLINE);
    await new Promise((r) => setTimeout(r, 20));
    screen.getByText(HEADLINE);
    for (const name of ["CA Final", "CA Intermediate", "CA Foundation"]) screen.getByRole("heading", { name });
    fireEvent.click(screen.getByText("Start CA Final"));
    expect(window.location.pathname).toBe("/login");
  });

  it("is never shown to a returning student", async () => {
    setSessionHint(true);
    open("/");
    expect(screen.queryByText(HEADLINE)).toBeNull();
    await waitFor(() => expect(document.querySelector(".subject-grid")).not.toBeNull());
    expect(screen.queryByText(HEADLINE)).toBeNull();
  });

  it("still sends signed-out visitors of app pages to sign in", async () => {
    server.failing.add("GET /auth/me");
    open("/settings");
    await waitFor(() => expect(window.location.pathname).toBe("/login"));
  });

  it("updates the demo chapter and checks the demo question", () => {
    server.failing.add("GET /auth/me");
    open("/");
    expect(screen.getByLabelText("Chapter progress").textContent).toBe("43%");
    fireEvent.click(screen.getByLabelText("Presentation and disclosure"));
    expect(screen.getByLabelText("Chapter progress").textContent).toBe("57%");
    fireEvent.click(screen.getByText("by 12.01.2025 - 20:00 hrs."));
    screen.getByText("Not this one. The answer is C.");
  });
});
