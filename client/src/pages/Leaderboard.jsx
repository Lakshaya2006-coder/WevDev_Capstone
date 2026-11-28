import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { io } from "socket.io-client";
import { useAuth } from "../context/AuthContext";

const API_URL = "https://wevdev-capstone.onrender.com/api";

function Leaderboard() {
  const { token } = useAuth();
  const navigate = useNavigate();

  const sessionId = sessionStorage.getItem("sessionId");

  const [players, setPlayers] = useState([]);
  const [message, setMessage] = useState("Loading leaderboard...");

  useEffect(() => {
    if (!sessionId) {
      navigate("/dashboard");
      return;
    }

    const socket = io("https://wevdev-capstone.onrender.com", {
      auth: { token },
    });

    socket.on("connect", () => {
      socket.emit("joinSession", sessionId);
    });

    socket.on("leaderboardUpdated", (data) => {
      setPlayers(data.leaderboard || []);
      setMessage("");
    });

    const fetchLeaderboard = async () => {
      try {
        const response = await fetch(
          `${API_URL}/sessions/${sessionId}/leaderboard`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load leaderboard");
        }

        setPlayers(data.leaderboard || []);
        setMessage("");
      } catch (error) {
        setMessage(error.message);
      }
    };

    fetchLeaderboard();

    return () => {
      socket.disconnect();
    };
  }, [sessionId, token, navigate]);

  return (
    <div style={styles.container}>
      <h1>🏆 QuizArena Leaderboard</h1>
      <p>Live Rankings</p>

      {message && <p>{message}</p>}

      {players.length === 0 && !message && (
        <p>No scores available yet.</p>
      )}

      {players.map((player, index) => (
        <div key={index} style={styles.row}>
          <h3>#{player.rank || index + 1}</h3>
          <strong>{player.playerName}</strong>
          <span>{player.score} points</span>
        </div>
      ))}

      <button
        style={styles.button}
        onClick={() => navigate("/dashboard")}
      >
        Back to Dashboard
      </button>
    </div>
  );
}

const styles = {
  container: {
    maxWidth: "650px",
    margin: "40px auto",
    padding: "20px",
    textAlign: "center",
    fontFamily: "Arial",
  },
  row: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "12px",
    margin: "10px 0",
    border: "1px solid #ddd",
    borderRadius: "8px",
  },
  button: {
    marginTop: "20px",
    padding: "12px 24px",
    background: "#2563eb",
    color: "white",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
  },
};

export default Leaderboard;