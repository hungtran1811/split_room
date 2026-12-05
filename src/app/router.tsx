import { lazy, Suspense } from "react";
import { HashRouter, Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { firebaseConfigured } from "../config/firebase";
import { LoginPage } from "../pages/LoginPage";
import { BootLoading } from "../shared/ui/BootLoading";
import { AppShell } from "./AppShell";
import { RouteErrorBoundary } from "./RouteErrorBoundary";
import { useSession } from "./SessionContext";

const DashboardPage = lazy(() =>
  import("../pages/DashboardPage").then((m) => ({ default: m.DashboardPage })),
);
const ExpensesPage = lazy(() =>
  import("../pages/ExpensesPage").then((m) => ({ default: m.ExpensesPage })),
);
const PaymentsPage = lazy(() =>
  import("../pages/PaymentsPage").then((m) => ({ default: m.PaymentsPage })),
);
const ReportsPage = lazy(() =>
  import("../pages/ReportsPage").then((m) => ({ default: m.ReportsPage })),
);
const CalendarPage = lazy(() =>
  import("../pages/CalendarPage").then((m) => ({ default: m.CalendarPage })),
);
const RentPage = lazy(() => import("../pages/RentPage").then((m) => ({ default: m.RentPage })));
const AdminPage = lazy(() => import("../pages/AdminPage").then((m) => ({ default: m.AdminPage })));

function PageOutlet() {
  const { pathname } = useLocation();
  return (
    <RouteErrorBoundary key={pathname}>
      <Suspense fallback={<BootLoading loading title="SplitRoom" />}>
        <Outlet />
      </Suspense>
    </RouteErrorBoundary>
  );
}

function AuthGate() {
  const { bootStatus, errorMessage } = useSession();

  if (!firebaseConfigured || bootStatus === "needs-config") {
    return (
      <BootLoading
        title="Chưa cấu hình Firebase"
        subtitle="Thiếu VITE_FB_API_KEY hoặc VITE_FB_PROJECT_ID. Sao chép .env.example thành .env.local, điền cấu hình Firebase, rồi chạy lại ứng dụng."
      />
    );
  }

  if (bootStatus === "error") {
    return (
      <BootLoading title="Không thể tải dữ liệu" subtitle={errorMessage || "Đã xảy ra lỗi không xác định."}>
        <button type="button" className="btn btn--primary btn--sm" onClick={() => window.location.reload()}>
          Thử lại
        </button>
      </BootLoading>
    );
  }

  if (bootStatus === "signed-out") {
    return <Navigate to="/login" replace />;
  }

  if (bootStatus !== "ready") {
    return <BootLoading loading title="SplitRoom" />;
  }

  return <Outlet />;
}

function LoginRoute() {
  const { bootStatus } = useSession();

  if (bootStatus === "ready") {
    return <Navigate to="/dashboard" replace />;
  }

  if (bootStatus === "loading") {
    return <BootLoading loading title="SplitRoom" />;
  }

  return <LoginPage />;
}

export function AppRouter() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/login" element={<LoginRoute />} />
        <Route element={<AuthGate />}>
          <Route element={<AppShell />}>
            <Route element={<PageOutlet />}>
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="dashboard" element={<DashboardPage />} />
              <Route path="expenses" element={<ExpensesPage />} />
              <Route path="payments" element={<PaymentsPage />} />
              <Route path="reports" element={<ReportsPage />} />
              <Route path="calendar" element={<CalendarPage />} />
              <Route path="rent" element={<RentPage />} />
              <Route path="admin" element={<AdminPage />} />
            </Route>
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </HashRouter>
  );
}
