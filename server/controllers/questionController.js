const Question = require("../models/Question");
const Quiz = require("../models/Quiz");

// Add Question
const addQuestion = async (req, res, next) => {
  try {
    const {
      questionText,
      options,
      correctAnswer,
      points,
      timeLimit,
    } = req.body;

    const { quizId } = req.params;

    if (!questionText || !Array.isArray(options) || options.length < 2) {
      return res.status(400).json({
        message: "Question text and at least two options are required",
      });
    }

    if (
      !Number.isInteger(correctAnswer) ||
      correctAnswer < 0 ||
      correctAnswer >= options.length
    ) {
      return res.status(400).json({
        message: "Invalid correct answer index",
      });
    }

    const quiz = await Quiz.findOne({
      _id: quizId,
      host: req.user.id,
    });

    if (!quiz) {
      return res.status(404).json({
        message: "Quiz not found",
      });
    }

    const question = await Question.create({
      quiz: quizId,
      questionText,
      options,
      correctAnswer,
      points,
      timeLimit,
    });

    res.status(201).json({
      message: "Question added successfully",
      question,
    });
  } catch (error) {
    next(error);
  }
};

// Get Questions
const getQuestions = async (req, res, next) => {
  try {
    const quiz = await Quiz.findOne({
      _id: req.params.quizId,
      host: req.user.id,
    });

    if (!quiz) {
      return res.status(404).json({
        message: "Quiz not found",
      });
    }

    const questions = await Question.find({
      quiz: req.params.quizId,
    }).select("-correctAnswer");

    res.status(200).json({
      count: questions.length,
      questions,
    });
  } catch (error) {
    next(error);
  }
};

// Delete Question
const deleteQuestion = async (req, res, next) => {
  try {
    const question = await Question.findById(req.params.questionId);

    if (!question) {
      return res.status(404).json({
        message: "Question not found",
      });
    }

    const quiz = await Quiz.findOne({
      _id: question.quiz,
      host: req.user.id,
    });

    if (!quiz) {
      return res.status(404).json({
        message: "Quiz not found",
      });
    }

    await question.deleteOne();

    res.status(200).json({
      message: "Question deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  addQuestion,
  getQuestions,
  deleteQuestion,
};