const express = require("express");
const router = express.Router();

const {
  createQuiz,
  getMyQuizzes,
  updateQuiz,
  deleteQuiz,
  getHostAnalytics,
} = require("../controllers/quizController");

const { protect } = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

// Host routes
router.post("/", protect, authorizeRoles("host"), createQuiz);

router.get("/my-quizzes", protect, authorizeRoles("host"), getMyQuizzes);

// Analytics route
router.get("/analytics", protect, authorizeRoles("host"), getHostAnalytics);

router.put("/:id", protect, authorizeRoles("host"), updateQuiz);

router.delete("/:id", protect, authorizeRoles("host"), deleteQuiz);

module.exports = router;