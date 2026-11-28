import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./HostQuizzes.css";

const API_URL = "https://wevdev-capstone.onrender.com/api";

function HostQuizzes() {
  const { token } = useAuth();

  const [quizzes, setQuizzes] = useState([]);
  const [selectedQuiz, setSelectedQuiz] = useState(null);

  const [quizData, setQuizData] = useState({
    title: "",
    description: "",
  });

  const [questionData, setQuestionData] = useState({
    questionText: "",
    options: ["", "", "", ""],
    correctAnswer: "0",
    points: 10,
    timeLimit: 20,
  });

  const [questions, setQuestions] = useState([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };

  // Load host's quizzes
  const loadQuizzes = async () => {
    try {
      const response = await fetch(`${API_URL}/quizzes/my-quizzes`, {
        headers,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not load quizzes");
      }

      const list = Array.isArray(data)
        ? data
        : data.quizzes || [];

      setQuizzes(list);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    if (token) {
      loadQuizzes();
    }
  }, [token]);

  // Create quiz
  const handleQuizChange = (e) => {
    setQuizData({
      ...quizData,
      [e.target.name]: e.target.value,
    });
  };

  const createQuiz = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/quizzes`, {
        method: "POST",
        headers,
        body: JSON.stringify(quizData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Quiz creation failed");
      }

      const newQuiz = data.quiz || data;

      setQuizData({
        title: "",
        description: "",
      });

      setMessage("Quiz created successfully!");
      await loadQuizzes();

      if (newQuiz._id) {
        setSelectedQuiz(newQuiz);
        setQuestions([]);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Select a quiz and load its questions
  const selectQuiz = async (quiz) => {
    setSelectedQuiz(quiz);
    setQuestions([]);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `${API_URL}/questions/${quiz._id}`,
        { headers }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not load questions");
      }

      setQuestions(
        Array.isArray(data) ? data : data.questions || []
      );
    } catch (err) {
      setError(err.message);
    }
  };

  // Update question fields
  const handleQuestionChange = (e) => {
    setQuestionData({
      ...questionData,
      [e.target.name]: e.target.value,
    });
  };

  const handleOptionChange = (index, value) => {
    const updatedOptions = [...questionData.options];
    updatedOptions[index] = value;

    setQuestionData({
      ...questionData,
      options: updatedOptions,
    });
  };

  // Add question
  const addQuestion = async (e) => {
    e.preventDefault();

    if (!selectedQuiz) return;

    setError("");
    setMessage("");
    setLoading(true);

    try {
      const payload = {
        questionText: questionData.questionText,
        options: questionData.options.map((option) => option.trim()),
        correctAnswer: Number(questionData.correctAnswer),
        points: Number(questionData.points),
        timeLimit: Number(questionData.timeLimit),
      };

      const response = await fetch(
        `${API_URL}/questions/${selectedQuiz._id}`,
        {
          method: "POST",
          headers,
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not add question");
      }

      setMessage("Question added successfully!");

      setQuestionData({
        questionText: "",
        options: ["", "", "", ""],
        correctAnswer: "0",
        points: 10,
        timeLimit: 20,
      });

      await selectQuiz(selectedQuiz);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Delete question
  const deleteQuestion = async (questionId) => {
    if (!window.confirm("Are you sure you want to delete this question?")) {
      return;
    }

    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `${API_URL}/questions/${selectedQuiz._id}/${questionId}`,
        {
          method: "DELETE",
          headers,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not delete question");
      }

      setMessage("Question deleted successfully!");
      await selectQuiz(selectedQuiz);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="host-page">
      <nav className="host-navbar">
        <Link to="/dashboard" className="brand">
          QuizArena
        </Link>
        <Link to="/dashboard" className="back-link">
          Back to Dashboard
        </Link>
      </nav>

      <main className="host-container">
        <div className="host-heading">
          <h1>Quiz Management</h1>
          <p>Create quizzes and manage your questions.</p>
        </div>

        {error && <div className="host-error">{error}</div>}
        {message && <div className="host-success">{message}</div>}

        <section className="host-panel">
          <h2>Create New Quiz</h2>

          <form onSubmit={createQuiz}>
            <label>Quiz Title</label>
            <input
              type="text"
              name="title"
              placeholder="Example: JavaScript Basics"
              value={quizData.title}
              onChange={handleQuizChange}
              required
            />

            <label>Description</label>
            <textarea
              name="description"
              placeholder="Write a short quiz description"
              value={quizData.description}
              onChange={handleQuizChange}
              rows="3"
            />

            <button type="submit" disabled={loading}>
              {loading ? "Creating..." : "Create Quiz"}
            </button>
          </form>
        </section>

        <section className="host-panel">
          <h2>My Quizzes ({quizzes.length})</h2>

          {quizzes.length === 0 ? (
            <p className="empty-text">No quizzes created yet.</p>
          ) : (
            <div className="quiz-list">
              {quizzes.map((quiz) => (
                <div
                  className={`quiz-item ${
                    selectedQuiz?._id === quiz._id ? "selected" : ""
                  }`}
                  key={quiz._id}
                >
                  <div>
                    <h3>{quiz.title}</h3>
                    <p>{quiz.description || "No description"}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => selectQuiz(quiz)}
                  >
                    Manage Questions
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {selectedQuiz && (
          <section className="host-panel">
            <h2>Add Questions</h2>
            <p className="selected-title">
              Selected Quiz: <strong>{selectedQuiz.title}</strong>
            </p>

            <form onSubmit={addQuestion}>
              <label>Question</label>
              <textarea
                name="questionText"
                placeholder="Enter your question"
                value={questionData.questionText}
                onChange={handleQuestionChange}
                rows="3"
                required
              />

              <label>Answer Options</label>

              {questionData.options.map((option, index) => (
                <div className="option-field" key={index}>
                  <span>{String.fromCharCode(65 + index)}.</span>
                  <input
                    type="text"
                    placeholder={`Enter option ${index + 1}`}
                    value={option}
                    onChange={(e) =>
                      handleOptionChange(index, e.target.value)
                    }
                    required
                  />
                </div>
              ))}

              <label>Correct Answer</label>
              <select
                name="correctAnswer"
                value={questionData.correctAnswer}
                onChange={handleQuestionChange}
              >
                {questionData.options.map((option, index) => (
                  <option key={index} value={index}>
                    {String.fromCharCode(65 + index)}
                    {option.trim() ? ` - ${option}` : ""}
                  </option>
                ))}
              </select>

              <div className="question-settings">
                <div>
                  <label>Points</label>
                  <input
                    type="number"
                    name="points"
                    min="0"
                    value={questionData.points}
                    onChange={handleQuestionChange}
                    required
                  />
                </div>

                <div>
                  <label>Time Limit (seconds)</label>
                  <input
                    type="number"
                    name="timeLimit"
                    min="5"
                    value={questionData.timeLimit}
                    onChange={handleQuestionChange}
                    required
                  />
                </div>
              </div>

              <button type="submit" disabled={loading}>
                {loading ? "Adding..." : "Add Question"}
              </button>
            </form>

            <div className="question-list">
              <h3>Existing Questions ({questions.length})</h3>

              {questions.length === 0 ? (
                <p className="empty-text">No questions added yet.</p>
              ) : (
                questions.map((question, index) => (
                  <div className="question-item" key={question._id}>
                    <div>
                      <strong>
                        Q{index + 1}. {question.questionText}
                      </strong>
                      <p>{question.options.join(" | ")}</p>
                    </div>

                    <button
                      type="button"
                      className="delete-btn"
                      onClick={() => deleteQuestion(question._id)}
                    >
                      Delete
                    </button>
                  </div>
                ))
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default HostQuizzes;