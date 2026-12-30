/**
 * Sentry instrumentation. Imported first in src/main.tsx so Sentry.init runs
 * before the app renders. Leave VITE_SENTRY_DSN empty to disable reporting.
 */
import React from "react";
import * as Sentry from "@sentry/react";
import {
  createRoutesFromChildren,
  matchRoutes,
  Routes,
  useLocation,
  useNavigationType,
} from "react-router-dom";

const dsn = import.meta.env.VITE_SENTRY_DSN;

if (dsn) {
  Sentry.init({
    dsn,
    environment: import.meta.env.VITE_SENTRY_ENVIRONMENT ?? import.meta.env.MODE,
    release: import.meta.env.VITE_SENTRY_RELEASE,
    integrations: [
      // Tracks page loads and client-side navigations (React Router v7).
      Sentry.reactRouterBrowserTracingIntegration({
        useEffect: React.useEffect,
        useLocation,
        useNavigationType,
        createRoutesFromChildren,
        matchRoutes,
      }),
      // Session Replay: 10% of sessions, 100% of sessions that hit an error.
      Sentry.replayIntegration(),
    ],
    // Sample every trace in dev so verification is visible; 10% in production.
    tracesSampleRate: import.meta.env.PROD ? 0.1 : 1.0,
    replaysSessionSampleRate: 0.1,
    replaysOnErrorSampleRate: 1.0,
  });
}

/**
 * Wrapped react-router <Routes>: same API, but names navigations after the
 * matched route (e.g. /subject/:id) for Sentry traces.
 */
export const SentryRoutes = Sentry.wrapReactRouterRouting(Routes);
