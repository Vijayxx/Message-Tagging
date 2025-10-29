import React from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { LoginPage } from "./pages/Login";
import { HomePage } from "./pages/Home";
import { TagPage } from "./pages/Tag";
import { useAuth } from "./lib/auth";

const PrivateRoute: React.FC<React.PropsWithChildren> = ({ children }) => {
  const { state } = useAuth();
  const location = useLocation();

  if (!state) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <>{children}</>;
};

const App: React.FC = () => {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/"
        element={
          <PrivateRoute>
            <HomePage />
          </PrivateRoute>
        }
      />
      <Route
        path="/t/:tag"
        element={
          <PrivateRoute>
            <TagPage />
          </PrivateRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default App;
