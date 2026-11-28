const express = require("express");
const router = express.Router();

const {
  addQuestion,
  getQuestions,
  deleteQuestion,
} = require("../controllers/questionController");

const { protect } = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

// Authentication and host permission
router.use(protect);
router.use(authorizeRoles("host"));

// Add question to a quiz
router.post("/:quizId", addQuestion);

// Get questions of a quiz
router.get("/:quizId", getQuestions);

// Delete a question
router.delete("/:quizId/:questionId", deleteQuestion);

module.exports = router;