import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const API_URL = "https://wevdev-capstone.onrender.com/api";

function PlayerWaiting() {
  const { token } = useAuth();
  const navigate = useNavigate();

  const [status, setStatus] = useState("waiting");
  const [quizTitle, setQuizTitle] = useState("QuizArena Quiz");
  const [playerCount, setPlayerCount] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    const sessionId = sessionStorage.getItem("sessionId");

    if (!sessionId) {
      navigate("/player/join");
      return;
    }

    let isMounted = true;
    let isChecking = false;

    const checkSession = async () => {
      if (isChecking) return;
      isChecking = true;

      try {
        const response = await fetch(
          `${API_URL}/sessions/${sessionId}/status`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Could not check session");
        }

        if (!isMounted) return;

        setStatus(data.status);
        setQuizTitle(data.quizTitle || "QuizArena Quiz");
        setPlayerCount(data.playerCount || 0);
        setError("");

        if (data.status === "active") {
          navigate("/player/quiz", { replace: true });
        }

        if (data.status === "completed") {
          setError("This quiz has already ended.");
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message);
        }
      } finally {
        isChecking = false;
      }
    };

    checkSession();

    const intervalId = setInterval(checkSession, 2000);

    return () => {
      isMounted = false;
      clearInterval(intervalId);
    };
  }, [token, navigate]);

  return (
    <div className="player-waiting-page">
      <nav>
        <Link to="/dashboard">QuizArena</Link>
      </nav>

      <main>
        <div className="waiting-card">
          <div className="waiting-icon">🎯</div>

          <h1>You're In!</h1>

          <p>{quizTitle}</p>

          <div className="waiting-status">
            {status === "waiting" && "Waiting for host to start the quiz..."}
            {status === "active" && "Quiz started! Opening questions..."}
            {status === "completed" && "This quiz has ended."}
          </div>

          <p>Players joined: {playerCount}</p>

          {status === "waiting" && (
            <p>Please stay here. The page checks for updates automatically.</p>
          )}

          {error && <p>{error}</p>}

          {status === "completed" && (
            <Link to="/dashboard">Return to Dashboard</Link>
          )}
        </div>
      </main>
    </div>
  );
}

export default PlayerWaiting;