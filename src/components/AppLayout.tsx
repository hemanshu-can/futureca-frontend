import { useCallback, useEffect, useMemo, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import ProgramSwitcher from "./ProgramSwitcher";
import { useAuth } from "../context/AuthContext";
import { useProgress } from "../context/ProgressContext";
import { fetchSubjects } from "../api/subjects";
import { fetchNotifications } from "../api/notifications";
import type { NotificationItem, SubjectMeta } from "../types";
import { formatDateTime, initials } from "../lib/format";

export interface AppData {
  subjects: SubjectMeta[];
  notifications: NotificationItem[];
  subjectsLoaded: boolean;
  refreshSubjects: () => Promise<void>;
}

const TITLES: Record<string, { title: string; sub: string }> = {
  "/": { title: "Dashboard", sub: "Overall & subject-wise progress" },
  "/study-planner": { title: "AI Study Planner", sub: "Plan your preparation with AI" },
  "/purchases": { title: "Purchases", sub: "Your plan & billing history" },
  "/feedback": { title: "Feedback", sub: "Tell us how we can improve" },
  "/settings": { title: "Settings", sub: "Account & preferences" },
};

const TICKER_ITEMS = [
  "Limited offer: Financial Reporting is free — all other subjects at ₹1,299 each.",
  "CA Final May 2027 exam dates are out — check your countdown on the dashboard.",
  "Study reminder: 15 minutes of daily revision keeps your concepts fresh.",
  "Always verify exam updates and cancellations on the official ICAI portal.",
];

const NOTIF_TAGS: Record<string, { tag: string; cls: string }> = {
  offer: { tag: "Offer", cls: "violet" },
  exam: { tag: "Exam", cls: "gold" },
  study: { tag: "Study", cls: "teal" },
  announcement: { tag: "News", cls: "gold" },
};

function Icon({ name }: { name: string }) {
  const paths: Record<string, React.ReactNode> = {
    dash: <path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z" />,
    ai: <path d="M9.9 15.5a2 2 0 0 0-1.4-1.4l-6.1-1.6a.5.5 0 0 1 0-1l6.1-1.6a2 2 0 0 0 1.4-1.4l1.6-6.1a.5.5 0 0 1 1 0l1.6 6.1a2 2 0 0 0 1.4 1.4l6.1 1.6a.5.5 0 0 1 0 1l-6.1 1.6a2 2 0 0 0-1.4 1.4l-1.6 6.1a.5.5 0 0 1-1 0zM20 3v4M22 5h-4M4 17v2M5 18H3" />,
    book: <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />,
    lock: <path d="M5 11h14v9H5zM8 11V8a4 4 0 0 1 8 0v3" />,
    card: <path d="M2 5h20v14H2zM2 10h20" />,
    feedback: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />,
    settings: <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />,
    bell: <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0" />,
    shield: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />,
    logout: <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />,
  };
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {paths[name]}
    </svg>
  );
}

export default function AppLayout() {
  const { user, signOut } = useAuth();
  const { summary, refresh: refreshProgress } = useProgress();
  const location = useLocation();
  const navigate = useNavigate();
  const [subjects, setSubjects] = useState<SubjectMeta[]>([]);
  const [subjectsLoaded, setSubjectsLoaded] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const loadSubjects = useCallback(async () => {
    try {
      const list = await fetchSubjects();
      setSubjects(list);
    } finally {
      setSubjectsLoaded(true);
    }
  }, []);

  // Used after a purchase: the new subject also has to appear in the progress.
  const refreshSubjects = useCallback(async () => {
    refreshProgress().catch(() => undefined);
    await loadSubjects();
  }, [loadSubjects, refreshProgress]);

  useEffect(() => {
    loadSubjects().catch(() => undefined);
    fetchNotifications()
      .then(setNotifications)
      .catch(() => undefined);
  }, [loadSubjects]);

  const heading = useMemo(() => {
    if (location.pathname.startsWith("/subject/")) {
      if (location.pathname.includes("/paper/")) return { title: "Question Paper", sub: "Past exam paper" };
      return { title: "Subject", sub: "Syllabus explorer" };
    }
    return TITLES[location.pathname] ?? { title: "Future CA", sub: "" };
  }, [location.pathname]);

  const navItem = (to: string, icon: string, label: string, end?: boolean, badge?: string) => (
    <NavLink to={to} end={end} className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}>
      <span className="nav-ico">
        <Icon name={icon} />
      </span>
      <span className="nav-name">{label}</span>
      {badge && <span className="nav-badge">{badge}</span>}
    </NavLink>
  );

  return (
    <div className="app app-student">
      <div className="notice-ticker" aria-label="Announcements">
        <span className="notice-tag">Notice</span>
        <div className="notice-track-wrap">
          <div className="notice-track">
            {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, i) => (
              <span className="notice-item" key={i} aria-hidden={i >= TICKER_ITEMS.length || undefined}>
                {item}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="app-body">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">CA</div>
          <div className="brand-text">
            <span className="brand-name">Future CA</span>
            <span className="brand-sub">Syllabus Tracker</span>
          </div>
        </div>

        <nav className="nav">
          <ProgramSwitcher />
          <div className="nav-label">Study</div>
          {navItem("/", "dash", "Dashboard", true)}
          {navItem("/study-planner", "ai", "AI Study Planner", false, "NEW")}

          <div className="nav-label">Subjects</div>
          {subjects.map((s) => {
            const prog = summary?.subjects.find((p) => p.subjectId === s.id);
            const pctLabel = prog?.total ? `${prog.pct}%` : "";
            if (!s.owned) {
              return (
                <NavLink
                  key={s.id}
                  to={`/subject/${s.id}`}
                  className={({ isActive }) => `nav-item locked${isActive ? " active" : ""}`}
                >
                  <span className="nav-ico">
                    <Icon name="lock" />
                  </span>
                  <span className="nav-name">{s.short}</span>
                  <span className="nav-code">{s.paper}</span>
                  <span className="nav-lock">
                    <Icon name="lock" />
                  </span>
                </NavLink>
              );
            }
            return (
              <NavLink
                key={s.id}
                to={`/subject/${s.id}`}
                className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}
              >
                <span className="nav-ico">
                  <span className="sc-dot" style={{ background: s.color }} />
                </span>
                <span className="nav-name">{s.short}</span>
                <span className="nav-code">{s.paper}</span>
                {pctLabel && <span className="nav-pct">{pctLabel}</span>}
              </NavLink>
            );
          })}

          <div className="nav-label">More</div>
          {navItem("/purchases", "card", "Purchases")}
          {navItem("/feedback", "feedback", "Feedback")}
          {navItem("/settings", "settings", "Settings")}

          {user?.role === "admin" && (
            <>
              <div className="nav-label">Manage</div>
              {navItem("/admin", "shield", "Admin Console")}
            </>
          )}
        </nav>

        <div className="sidebar-footer">
          <div className="profile">
            <div className="profile-avatar">{initials(user?.name ?? "")}</div>
            <div className="profile-info">
              <span className="profile-name">{user?.name}</span>
              <span className="profile-email">{user?.email}</span>
            </div>
            <button className="profile-logout" title="Sign out" onClick={() => { signOut(); navigate("/login"); }}>
              <Icon name="logout" />
            </button>
          </div>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <div className="topbar-titles">
            <h1>{heading.title}</h1>
            <span className="topbar-sub">{heading.sub}</span>
          </div>
          <div className="topbar-right">
            <button className="notif-btn" aria-label="Notifications" onClick={() => setDrawerOpen(true)}>
              <Icon name="bell" />
              {notifications.length > 0 && <span className="badge-dot">{notifications.length}</span>}
            </button>
          </div>
        </header>

        <div className="content">
          <Outlet context={{ subjects, notifications, subjectsLoaded, refreshSubjects } satisfies AppData} />
        </div>
      </div>
      </div>

      {drawerOpen && (
        <>
          <div className="notif-backdrop" onClick={() => setDrawerOpen(false)} />
          <aside className="notif-drawer">
            <div className="notif-head">
              <div>
                <div className="card-title">Notifications</div>
                <span className="muted" style={{ fontSize: 12 }}>{notifications.length} new</span>
              </div>
              <button className="icon-btn" aria-label="Close" onClick={() => setDrawerOpen(false)}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M18 6L6 18M6 6l12 12" /></svg>
              </button>
            </div>
            <div className="notif-list">
              {notifications.length === 0 && <div className="notif-empty">No notifications — they're all muted in Settings.</div>}
              {notifications.map((n) => {
                const meta = NOTIF_TAGS[n.type] ?? { tag: "News", cls: "gold" };
                return (
                  <div className="notif-item" key={n.id}>
                    <div className="notif-item-top">
                      <span className={`pill ${meta.cls}`}>{meta.tag}</span>
                      <span className="notif-time">{formatDateTime(n.createdAt)}</span>
                    </div>
                    <div className="notif-title">{n.title}</div>
                    <div className="notif-body">{n.body}</div>
                  </div>
                );
              })}
            </div>
          </aside>
        </>
      )}
    </div>
  );
}
