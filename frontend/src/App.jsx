import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { PetugasLayout } from "@/components/layout/PetugasLayout";
import { LoginPage } from "@/pages/LoginPage";
import { AdminDashboardPage } from "@/pages/admin/AdminDashboardPage";
import { PelangganPage } from "@/pages/admin/PelangganPage";
import { MonitoringSurveiPage } from "@/pages/admin/MonitoringSurveiPage";
import { UsersPage } from "@/pages/admin/UsersPage";
import { PetugasHomePage } from "@/pages/petugas/PetugasHomePage";
import { PetugasHistoryPage } from "@/pages/petugas/PetugasHistoryPage";
import { SurveiMapPage } from "@/pages/SurveiMapPage";

const ProtectedRoute = ({ allowedRoles, children }) => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={user.role === "admin" ? "/admin" : "/petugas"} replace />;
  }
  return children;
};

const RootRedirect = () => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === "admin" ? "/admin" : "/petugas"} replace />;
};

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster position="top-right" toastOptions={{ duration: 3500 }} />
        <Routes>
          <Route path="/" element={<RootRedirect />} />
          <Route path="/login" element={<LoginPage />} />

          {/* Admin Web Routes */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<AdminDashboardPage />} />
            <Route path="pelanggan" element={<PelangganPage />} />
            <Route path="monitoring" element={<MonitoringSurveiPage />} />
            <Route path="peta" element={<SurveiMapPage />} />
            <Route path="users" element={<UsersPage />} />
          </Route>

          {/* Petugas Android PWA Routes */}
          <Route
            path="/petugas"
            element={
              <ProtectedRoute allowedRoles={["petugas", "admin"]}>
                <PetugasLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<PetugasHomePage />} />
            <Route path="peta" element={<SurveiMapPage />} />
            <Route path="riwayat" element={<PetugasHistoryPage />} />
          </Route>

          <Route path="*" element={<RootRedirect />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
