import { Navigate, Route } from "react-router-dom";
import { SentryRoutes } from "./instrument";
import { useAuth } from "./context/AuthContext";
import { ProgressProvider } from "./context/ProgressContext";
import { ProgramProvider } from "./context/ProgramContext";
import Login from "./pages/Login";
import AppLayout from "./components/AppLayout";
import PlannerChat from "./components/PlannerChat";
import Dashboard from "./pages/Dashboard";
import SubjectDetail from "./pages/SubjectDetail";
import QuestionPaperView from "./pages/QuestionPaperView";
import Purchases from "./pages/Purchases";
import Feedback from "./pages/Feedback";
import Settings from "./pages/Settings";
import AdminLayout from "./pages/admin/AdminLayout";
import AdminOverview from "./pages/admin/AdminOverview";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminProducts from "./pages/admin/AdminProducts";
import AdminPurchases from "./pages/admin/AdminPurchases";
import AdminNotifications from "./pages/admin/AdminNotifications";
import AdminFeedbacks from "./pages/admin/AdminFeedbacks";
import type { ReactNode } from "react";

function Spinner() {
  return (
    <div className="loading">
      <div className="spinner" />
    </div>
  );
}

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function AdminRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== "admin") return <Navigate to="/" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <SentryRoutes>
      <Route path="/login" element={<Login />} />

      <Route
        path="/"
        element={
          <ProtectedRoute>
            <ProgramProvider>
              <ProgressProvider>
                <AppLayout />
              </ProgressProvider>
            </ProgramProvider>
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="subject/:id" element={<SubjectDetail />} />
        <Route path="subject/:id/paper/:examKey" element={<QuestionPaperView />} />
        <Route path="study-planner" element={<PlannerChat />} />
        <Route path="purchases" element={<Purchases />} />
        <Route path="feedback" element={<Feedback />} />
        <Route path="settings" element={<Settings />} />
      </Route>

      <Route
        path="/admin"
        element={
          <AdminRoute>
            <AdminLayout />
          </AdminRoute>
        }
      >
        <Route index element={<AdminOverview />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="products" element={<AdminProducts />} />
        <Route path="purchases" element={<AdminPurchases />} />
        <Route path="notifications" element={<AdminNotifications />} />
        <Route path="feedbacks" element={<AdminFeedbacks />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </SentryRoutes>
  );
}
