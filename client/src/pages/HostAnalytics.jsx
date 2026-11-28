import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const API_URL = "https://wevdev-capstone.onrender.com/api";

function HostAnalytics() {
  const { token } = useAuth();
  const navigate = useNavigate();

  const [analytics, setAnalytics] = useState(null);
  const [quizAnalytics, setQuizAnalytics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const response = await fetch(
          `${API_URL}/quizzes/analytics`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load analytics");
        }

        setAnalytics(data.analytics);
        setQuizAnalytics(data.quizAnalytics || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, [token]);

  if (loading) {
    return <h2 style={styles.center}>Loading analytics...</h2>;
  }

  if (error) {
    return (
      <div style={styles.center}>
        <h2>Unable to load analytics</h2>
        <p>{error}</p>
        <button style={styles.button} onClick={() => navigate("/dashboard")}>
          Back to Dashboard
        </button>
      </div>
    );
  }

  const stats = [
    {
      title: "Total Quizzes",
      value: analytics?.totalQuizzes ?? 0,
      icon: "📝",
    },
    {
      title: "Sessions Hosted",
      value: analytics?.totalSessions ?? 0,
      icon: "🎮",
    },
    {
      title: "Total Participants",
      value: analytics?.totalParticipants ?? 0,
      icon: "👥",
    },
    {
      title: "Average Score",
      value: analytics?.averageScore ?? 0,
      icon: "🏆",
    },
  ];

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <div>
          <h1>📊 Host Analytics</h1>
          <p>Track your QuizArena performance</p>
        </div>

        <button
          style={styles.button}
          onClick={() => navigate("/dashboard")}
        >
          Dashboard
        </button>
      </header>

      <div style={styles.statsGrid}>
        {stats.map((stat) => (
          <div style={styles.card} key={stat.title}>
            <h2>{stat.icon}</h2>
            <p>{stat.title}</p>
            <h2>{stat.value}</h2>
          </div>
        ))}
      </div>

      <section style={styles.section}>
        <h2>Quiz Performance</h2>

        {quizAnalytics.length === 0 ? (
          <p>No quiz data available yet.</p>
        ) : (
          <div style={styles.tableWrapper}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th>Quiz Name</th>
                  <th>Sessions</th>
                  <th>Participants</th>
                  <th>Average Score</th>
                </tr>
              </thead>

              <tbody>
                {quizAnalytics.map((quiz) => (
                  <tr key={quiz.quizId}>
                    <td>{quiz.title}</td>
                    <td>{quiz.sessionsHosted}</td>
                    <td>{quiz.participants}</td>
                    <td>{quiz.averageScore}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p style={styles.footer}>
        Total answer submissions: {analytics?.totalResults ?? 0}
      </p>
    </div>
  );
}

const styles = {
  container: {
    maxWidth: "1100px",
    margin: "35px auto",
    padding: "20px",
    fontFamily: "Arial, sans-serif",
  },
  center: {
    textAlign: "center",
    marginTop: "100px",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "15px",
    marginBottom: "30px",
  },
  statsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
    gap: "20px",
  },
  card: {
    background: "#f3f4f6",
    padding: "22px",
    borderRadius: "12px",
    textAlign: "center",
    border: "1px solid #e5e7eb",
  },
  section: {
    marginTop: "40px",
  },
  tableWrapper: {
    overflowX: "auto",
    marginTop: "20px",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    textAlign: "left",
  },
  button: {
    padding: "12px 20px",
    background: "#2563eb",
    color: "white",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
  },
  footer: {
    marginTop: "25px",
    color: "#666",
  },
};

export default HostAnalytics;