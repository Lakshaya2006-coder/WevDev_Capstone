const express = require("express");
const router = express.Router();

const {
  createSession,
  joinSession,
  getSessionStatus,
  startSession,
  getCurrentQuestion,
  submitAnswer,
  nextQuestion,
  endSession,
  getLeaderboard,
} = require("../controllers/sessionController");

const { protect } = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

// Create session - Host
router.post("/", protect, authorizeRoles("host"), createSession);

// Join session - Player
router.post("/join", protect, authorizeRoles("player"), joinSession);

// Get session status
router.get("/:sessionId/status", protect, getSessionStatus);

// Start session - Host
router.post("/:sessionId/start", protect, authorizeRoles("host"), startSession);

// Get current question
router.get("/:sessionId/current-question", protect, getCurrentQuestion);

// Submit answer - Player
router.post("/:sessionId/answer", protect, authorizeRoles("player"), submitAnswer);

// Next question - Host
router.post("/:sessionId/next", protect, authorizeRoles("host"), nextQuestion);

// End session - Host
router.post("/:sessionId/end", protect, authorizeRoles("host"), endSession);

// Get leaderboard
router.get("/:sessionId/leaderboard", protect, getLeaderboard);

module.exports = router;