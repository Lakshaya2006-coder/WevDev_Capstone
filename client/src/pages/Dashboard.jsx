import { useAuth } from "../context/AuthContext";
import { useNavigate, Link } from "react-router-dom";

function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="dashboard">

      {/* Navbar */}
      <nav className="navbar">
        <h2>QuizArena</h2>

        <button className="logout-btn" onClick={handleLogout}>
          Logout
        </button>
      </nav>

      <main className="dashboard-content">

        {/* Welcome Section */}
        <div className="welcome-card">
          <h1>Hello, {user?.name}! 👋</h1>

          <p>Welcome to your QuizArena dashboard.</p>

          <div className="role-badge">
            {user?.role === "host"
              ? "HOST ACCOUNT"
              : "PLAYER ACCOUNT"}
          </div>
        </div>

        {/* HOST DASHBOARD */}
        {user?.role === "host" ? (

          <div className="feature-grid">

            <div className="feature-card">
              <h3>Create and Manage Quizzes</h3>

              <p>
                Create quizzes, add questions and manage your quiz content.
              </p>

              <Link className="dashboard-link" to="/host/quizzes">
                Open Quiz Management
              </Link>
            </div>

            <div className="feature-card">
              <h3>Host Live Quiz</h3>

              <p>
                Start a live session and invite players using a joining code.
              </p>

              <Link className="dashboard-link" to="/host/live">
                Open Live Hosting
              </Link>
            </div>

            <div className="feature-card">
              <h3>Quiz Analytics</h3>

              <p>
                View player scores and quiz performance.
              </p>

              <span>Coming next</span>
            </div>

          </div>

        ) : (

          /* PLAYER DASHBOARD */
          <div className="feature-grid">

            <div className="feature-card">
              <h3>Join Quiz</h3>

              <p>
                Enter a six-digit joining code to participate in a live quiz.
              </p>

              <Link className="dashboard-link" to="/player/join">
                Join a Quiz
              </Link>
            </div>

            <div className="feature-card">
              <h3>My Results</h3>

              <p>
                Check your quiz scores and performance.
              </p>

              <span>Coming next</span>
            </div>

          </div>

        )}

      </main>
    </div>
  );
}

export default Dashboard;