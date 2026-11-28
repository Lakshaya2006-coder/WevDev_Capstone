import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./PlayerJoin.css";

const API_URL = "https://wevdev-capstone.onrender.com/api";

function PlayerJoin() {
  const { token } = useAuth();
  const navigate = useNavigate();

  const [joinCode, setJoinCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const handleJoin = async (e) => {
    e.preventDefault();

    setError("");
    setMessage("");

    if (!/^\d{6}$/.test(joinCode)) {
      setError("Please enter a valid six-digit joining code.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/sessions/join`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ joinCode }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not join quiz");
      }

      setMessage("You joined the quiz successfully!");

      // Save session information for the gameplay page
      sessionStorage.setItem("sessionId", data.sessionId);
      sessionStorage.setItem("quizId", data.quizId);

      navigate("/player/waiting");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="player-join-page">
      <nav className="player-navbar">
        <Link to="/dashboard" className="player-brand">
          QuizArena
        </Link>

        <Link to="/dashboard" className="player-back">
          Dashboard
        </Link>
      </nav>

      <main className="player-join-container">
        <div className="player-join-card">
          <div className="join-icon">🎯</div>

          <h1>Join a Live Quiz</h1>

          <p>
            Enter the six-digit joining code shared by your host.
          </p>

          {error && (
            <div className="player-error">{error}</div>
          )}

          {message && (
            <div className="player-success">{message}</div>
          )}

          <form onSubmit={handleJoin}>
            <label htmlFor="joinCode">Joining Code</label>

            <input
              id="joinCode"
              type="text"
              inputMode="numeric"
              maxLength="6"
              placeholder="Enter 6-digit code"
              value={joinCode}
              onChange={(e) =>
                setJoinCode(e.target.value.replace(/\D/g, "").slice(0, 6))
              }
              required
            />

            <button type="submit" disabled={loading}>
              {loading ? "Joining..." : "Join Quiz"}
            </button>
          </form>

          <p className="join-help">
            Make sure your host has created a live session.
          </p>
        </div>
      </main>
    </div>
  );
}

export default PlayerJoin;