import { useCallback, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const API_URL = "https://wevdev-capstone.onrender.com/api";
const SOCKET_URL = "https://wevdev-capstone.onrender.com";

function PlayerQuiz() {
  const navigate = useNavigate();
  const { token } = useAuth();

  const sessionId = sessionStorage.getItem("sessionId");

  const [question, setQuestion] = useState(null);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const socketRef = useRef(null);
  const submittedRef = useRef(false);
  const loadedIndexRef = useRef(null);
  const loadingIndexRef = useRef(false);

  const fetchCurrentQuestion = useCallback(async () => {
    if (!sessionId || !token || loadingIndexRef.current) return;

    loadingIndexRef.current = true;

    try {
      const response = await fetch(
        `${API_URL}/sessions/${sessionId}/current-question`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 400 || response.status === 404) {
          setMessage(data.message || "Waiting for the next question...");
          return;
        }

        throw new Error(data.message || "Unable to load question");
      }

      if (!data.question) return;

      const newIndex = data.question.questionIndex;

      if (loadedIndexRef.current === newIndex) return;

      loadedIndexRef.current = newIndex;

      setQuestion(data.question);
      setSelectedAnswer(null);
      setSubmitted(false);
      submittedRef.current = false;
      setSubmitting(false);
      setMessage("");

      // Use server-calculated remaining time
      setTimeLeft(data.question.remainingTime);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
      loadingIndexRef.current = false;
    }
  }, [sessionId, token]);

  // Connect Socket.IO and listen for question updates
  useEffect(() => {
    if (!token || !sessionId) {
      navigate("/dashboard");
      return;
    }

    const socket = io(SOCKET_URL, {
      auth: {
        token,
      },
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      socket.emit("joinSession", sessionId);
      fetchCurrentQuestion();
    });

    socket.on("questionUpdated", (data) => {
      if (data.sessionId === sessionId) {
        loadedIndexRef.current = null;
        fetchCurrentQuestion();
      }
    });

    socket.on("sessionCompleted", (data) => {
      if (!data.sessionId || data.sessionId === sessionId) {
        navigate("/leaderboard");
      }
    });

    socket.on("connect_error", (error) => {
      console.error("Socket connection error:", error.message);
    });

    // Initial HTTP request
    fetchCurrentQuestion();

    // Polling fallback
    const interval = setInterval(() => {
      fetchCurrentQuestion();
    }, 3000);

    return () => {
      clearInterval(interval);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [token, sessionId, navigate, fetchCurrentQuestion]);

  // Countdown timer
  useEffect(() => {
    if (!question || submitted || timeLeft <= 0) return;

    const timer = setInterval(() => {
      setTimeLeft((previous) => {
        if (previous <= 1) {
          clearInterval(timer);
          return 0;
        }

        return previous - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [question, submitted, timeLeft]);

  // Submit answer
  const handleSubmit = async () => {
    if (
      selectedAnswer === null ||
      submittedRef.current ||
      submitting ||
      !question
    ) {
      return;
    }

    submittedRef.current = true;
    setSubmitting(true);

    try {
      const response = await fetch(
        `${API_URL}/sessions/${sessionId}/answer`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            questionId: question._id,
            selectedAnswer,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Answer submission failed");
      }

      setSubmitted(true);
      setMessage(data.message || "Answer submitted successfully!");
    } catch (error) {
      submittedRef.current = false;
      setMessage(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  // Automatically lock answer when time expires
  useEffect(() => {
    if (timeLeft === 0 && question && !submitted) {
      setSubmitted(true);
      submittedRef.current = true;
      setMessage("Time is up! Waiting for the host to continue.");
    }
  }, [timeLeft, question, submitted]);

  if (loading) {
    return <h2>Loading question...</h2>;
  }

  if (!question) {
    return (
      <div style={styles.container}>
        <h2>QuizArena</h2>
        <p>{message || "Waiting for the host to start the quiz..."}</p>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <h1 style={styles.heading}>QuizArena</h1>

        <div style={styles.timer}>
          Time Left: {timeLeft}s
        </div>

        <h2 style={styles.question}>
          {question.questionText}
        </h2>

        <div style={styles.options}>
          {question.options?.map((option, index) => (
            <button
              key={index}
              type="button"
              disabled={submitted || submitting || timeLeft === 0}
              onClick={() => setSelectedAnswer(index)}
              style={{
                ...styles.option,
                ...(selectedAnswer === index
                  ? styles.selectedOption
                  : {}),
              }}
            >
              {option}
            </button>
          ))}
        </div>

        {!submitted ? (
          <button
            type="button"
            onClick={handleSubmit}
            disabled={
              selectedAnswer === null ||
              submitting ||
              timeLeft === 0
            }
            style={styles.submitButton}
          >
            {submitting ? "Submitting..." : "Submit Answer"}
          </button>
        ) : (
          <p style={styles.success}>
            {message || "Answer submitted. Waiting for next question..."}
          </p>
        )}

        {message && !submitted && (
          <p style={styles.message}>{message}</p>
        )}
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: "100vh",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    background: "#f3f4f6",
    padding: "20px",
    fontFamily: "Arial, sans-serif",
  },

  card: {
    width: "100%",
    maxWidth: "650px",
    background: "#ffffff",
    padding: "30px",
    borderRadius: "14px",
    boxShadow: "0 5px 20px rgba(0,0,0,0.08)",
  },

  heading: {
    textAlign: "center",
    color: "#4f46e5",
    marginBottom: "20px",
  },

  timer: {
    textAlign: "center",
    fontSize: "22px",
    fontWeight: "bold",
    color: "#dc2626",
    marginBottom: "25px",
  },

  question: {
    fontSize: "22px",
    marginBottom: "25px",
    color: "#111827",
  },

  options: {
    display: "flex",
    flexDirection: "column",
    gap: "12px",
  },

  option: {
    padding: "15px",
    border: "2px solid #d1d5db",
    borderRadius: "8px",
    background: "#ffffff",
    cursor: "pointer",
    textAlign: "left",
    fontSize: "16px",
    color: "#111827",
  },

  selectedOption: {
    border: "2px solid #4f46e5",
    background: "#eef2ff",
  },

  submitButton: {
    width: "100%",
    padding: "14px",
    marginTop: "25px",
    background: "#4f46e5",
    color: "#ffffff",
    border: "none",
    borderRadius: "8px",
    fontSize: "16px",
    fontWeight: "bold",
    cursor: "pointer",
  },

  success: {
    textAlign: "center",
    color: "#059669",
    marginTop: "20px",
    fontWeight: "bold",
  },

  message: {
    textAlign: "center",
    marginTop: "15px",
    color: "#dc2626",
  },
};

export default PlayerQuiz;