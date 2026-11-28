import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import { AuthProvider, useAuth } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";

import HostQuizzes from "./pages/HostQuizzes";
import HostLive from "./pages/HostLive";
import HostAnalytics from "./pages/HostAnalytics";

import PlayerJoin from "./pages/PlayerJoin";
import PlayerWaiting from "./pages/PlayerWaiting";
import PlayerQuiz from "./pages/PlayerQuiz";
import Leaderboard from "./pages/Leaderboard";

import "./index.css";

function RoleRoute({ children, roles }) {
  const { user } = useAuth();

  if (!user) return <Navigate to="/login" replace />;

  if (!roles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route
            path="/dashboard"
            element={<ProtectedRoute><Dashboard /></ProtectedRoute>}
          />

          <Route
            path="/host/quizzes"
            element={<RoleRoute roles={["host"]}><HostQuizzes /></RoleRoute>}
          />

          <Route
            path="/host/live"
            element={<RoleRoute roles={["host"]}><HostLive /></RoleRoute>}
          />

          <Route
            path="/host/analytics"
            element={<RoleRoute roles={["host"]}><HostAnalytics /></RoleRoute>}
          />

          <Route
            path="/player/join"
            element={<RoleRoute roles={["player"]}><PlayerJoin /></RoleRoute>}
          />

          <Route
            path="/player/waiting"
            element={<RoleRoute roles={["player"]}><PlayerWaiting /></RoleRoute>}
          />

          <Route
            path="/player/quiz"
            element={<RoleRoute roles={["player"]}><PlayerQuiz /></RoleRoute>}
          />

          <Route
            path="/leaderboard"
            element={
              <RoleRoute roles={["host", "player"]}>
                <Leaderboard />
              </RoleRoute>
            }
          />

          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;