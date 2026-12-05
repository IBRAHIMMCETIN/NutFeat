import { lazy, type ComponentType } from "react";
import { Navigate, Route, Routes } from "react-router";
import { AppLayout } from "./components/AppLayout";
import { useAuth } from "./lib/auth";
import { LoginPage } from "./pages/LoginPage";

// Sayfalar ayrı parçalara bölünür (Recharts vb. yalnızca gereken sayfada yüklenir).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const page = <K extends string>(loader: () => Promise<Record<K, ComponentType<any>>>, name: K) =>
  lazy(() => loader().then((m) => ({ default: m[name] })));
const OverviewPage = page(() => import("./pages/OverviewPage"), "OverviewPage");
const ClientsPage = page(() => import("./pages/ClientsPage"), "ClientsPage");
const NewClientPage = page(() => import("./pages/NewClientPage"), "NewClientPage");
const ClientDetailPage = page(() => import("./pages/ClientDetailPage"), "ClientDetailPage");
const DietPlanEditorPage = page(() => import("./pages/DietPlanEditorPage"), "DietPlanEditorPage");
const DietPlansPage = page(() => import("./pages/DietPlansPage"), "DietPlansPage");
const ReviewsPage = page(() => import("./pages/ReviewsPage"), "ReviewsPage");
const LabsPage = page(() => import("./pages/LabsPage"), "LabsPage");

export function App() {
  const { state } = useAuth();

  if (state.status !== "signedIn") {
    return (
      <Routes>
        <Route path="*" element={<LoginPage />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<OverviewPage />} />
        <Route path="clients" element={<ClientsPage />} />
        <Route path="clients/new" element={<NewClientPage />} />
        <Route path="clients/:clientId" element={<ClientDetailPage />} />
        <Route path="clients/:clientId/diet-plan/new" element={<DietPlanEditorPage key="new" mode="new" />} />
        <Route
          path="clients/:clientId/diet-plan/edit"
          element={<DietPlanEditorPage key="edit" mode="edit" />}
        />
        <Route path="diet-plans" element={<DietPlansPage />} />
        <Route path="reviews" element={<ReviewsPage />} />
        <Route path="labs" element={<LabsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
