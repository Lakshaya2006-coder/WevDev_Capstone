import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./HostLive.css";

const API_URL = "https://wevdev-capstone.onrender.com/api";

function HostLive() {
  const { token } = useAuth();
  const navigate = useNavigate();

  const [quizzes, setQuizzes] = useState([]);
  const [selectedQuiz, setSelectedQuiz] = useState("");
  const [session, setSession] = useState(null);
  const [status, setStatus] = useState("waiting");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };

  useEffect(() => {
    const loadQuizzes = async () => {
      try {
        const response = await fetch(`${API_URL}/quizzes/my-quizzes`, {
          headers,
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Could not load quizzes");
        }

        setQuizzes(Array.isArray(data) ? data : data.quizzes || []);
      } catch (err) {
        setError(err.message);
      }
    };

    loadQuizzes();
  }, [token]);

  const createSession = async () => {
    if (!selectedQuiz) {
      setError("Please select a quiz first.");
      return;
    }

    setLoading(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`${API_URL}/sessions`, {
        method: "POST",
        headers,
        body: JSON.stringify({ quizId: selectedQuiz }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not create session");
      }

      setSession(data.session);
      setStatus(data.session.status);

      sessionStorage.setItem("sessionId", data.session._id);

      setMessage("Live session created successfully!");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const startSession = async () => {
    setLoading(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `${API_URL}/sessions/${session._id}/start`,
        {
          method: "POST",
          headers,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not start quiz");
      }

      setSession(data.session);
      setStatus("active");
      setMessage("Quiz started successfully!");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const nextQuestion = async () => {
    setLoading(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `${API_URL}/sessions/${session._id}/next`,
        {
          method: "POST",
          headers,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not move forward");
      }

      const newStatus = data.status || "active";

      setStatus(newStatus);
      setMessage(data.message || "Question updated successfully.");

      if (newStatus === "completed") {
        setMessage("Quiz completed! Opening leaderboard...");
        navigate("/leaderboard");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const endSession = async () => {
    setLoading(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `${API_URL}/sessions/${session._id}/end`,
        {
          method: "POST",
          headers,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not end quiz");
      }

      setStatus("completed");
      setMessage("Quiz ended! Opening leaderboard...");

      navigate("/leaderboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="live-page">
      <nav className="live-navbar">
        <Link to="/dashboard">QuizArena</Link>
        <Link to="/dashboard">Back to Dashboard</Link>
      </nav>

      <main className="live-container">
        <h1>Host a Live Quiz</h1>

        <p className="live-subtitle">
          Create a session and invite players using your joining code.
        </p>

        {error && <div className="live-error">{error}</div>}
        {message && <div className="live-success">{message}</div>}

        {!session ? (
          <section className="live-card">
            <h2>Select Your Quiz</h2>

            {quizzes.length === 0 ? (
              <p>You haven't created any quizzes yet.</p>
            ) : (
              <>
                <select
                  value={selectedQuiz}
                  onChange={(e) => setSelectedQuiz(e.target.value)}
                >
                  <option value="">Choose a quiz</option>

                  {quizzes.map((quiz) => (
                    <option value={quiz._id} key={quiz._id}>
                      {quiz.title}
                    </option>
                  ))}
                </select>

                <button
                  onClick={createSession}
                  disabled={loading || !selectedQuiz}
                >
                  {loading ? "Creating..." : "Create Live Session"}
                </button>
              </>
            )}
          </section>
        ) : (
          <section className="live-card session-card">
            <h2>Live Session</h2>

            <p className="session-status">
              Status: <strong>{status.toUpperCase()}</strong>
            </p>

            <div className="join-code">
              <p>Share this joining code with players</p>
              <h1>{session.joinCode}</h1>
            </div>

            <p>Players joined: {session.players?.length || 0}</p>

            {status === "waiting" && (
              <button onClick={startSession} disabled={loading}>
                {loading ? "Starting..." : "Start Quiz"}
              </button>
            )}

            {status === "active" && (
              <>
                <button onClick={nextQuestion} disabled={loading}>
                  {loading ? "Please wait..." : "Next Question"}
                </button>

                <button
                  className="end-session-btn"
                  onClick={endSession}
                  disabled={loading}
                >
                  End Quiz
                </button>
              </>
            )}

            {status === "completed" && (
              <>
                <p className="completed-message">
                  This quiz session has been completed.
                </p>

                <button onClick={() => navigate("/leaderboard")}>
                  View Leaderboard
                </button>
              </>
            )}
          </section>
        )}
      </main>
    </div>
  );
}

export default HostLive;