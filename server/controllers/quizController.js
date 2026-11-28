const Quiz = require("../models/Quiz");
const Session = require("../models/Session");
const Result = require("../models/Result");

// Create Quiz
const createQuiz = async (req, res, next) => {
  try {
    const { title, description } = req.body;

    if (!title) {
      return res.status(400).json({
        message: "Quiz title is required",
      });
    }

    const quiz = await Quiz.create({
      title,
      description,
      host: req.user.id,
    });

    res.status(201).json({
      message: "Quiz created successfully",
      quiz,
    });
  } catch (error) {
    next(error);
  }
};

// Get all quizzes created by logged-in host
const getMyQuizzes = async (req, res, next) => {
  try {
    const quizzes = await Quiz.find({
      host: req.user.id,
    }).sort({ createdAt: -1 });

    res.status(200).json({
      count: quizzes.length,
      quizzes,
    });
  } catch (error) {
    next(error);
  }
};

// Update Quiz
const updateQuiz = async (req, res, next) => {
  try {
    const quiz = await Quiz.findOne({
      _id: req.params.id,
      host: req.user.id,
    });

    if (!quiz) {
      return res.status(404).json({
        message: "Quiz not found",
      });
    }

    quiz.title = req.body.title || quiz.title;
    quiz.description = req.body.description ?? quiz.description;

    await quiz.save();

    res.status(200).json({
      message: "Quiz updated successfully",
      quiz,
    });
  } catch (error) {
    next(error);
  }
};

// Delete Quiz
const deleteQuiz = async (req, res, next) => {
  try {
    const quiz = await Quiz.findOneAndDelete({
      _id: req.params.id,
      host: req.user.id,
    });

    if (!quiz) {
      return res.status(404).json({
        message: "Quiz not found",
      });
    }

    res.status(200).json({
      message: "Quiz deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

// Host Analytics
const getHostAnalytics = async (req, res, next) => {
  try {
    const hostId = req.user.id;

    const quizzes = await Quiz.find({ host: hostId }).select(
      "title createdAt"
    );

    const sessions = await Session.find({ host: hostId }).select(
      "quiz players status"
    );

    const sessionIds = sessions.map((session) => session._id);

    const results = await Result.find({
      session: { $in: sessionIds },
    }).select("session quiz totalScore");

    const totalParticipants = sessions.reduce(
      (total, session) => total + session.players.length,
      0
    );

    const totalScore = results.reduce(
      (total, result) => total + result.totalScore,
      0
    );

    const averageScore = results.length
      ? Number((totalScore / results.length).toFixed(2))
      : 0;

    const quizAnalytics = quizzes.map((quiz) => {
      const quizSessions = sessions.filter(
        (session) => session.quiz.toString() === quiz._id.toString()
      );

      const quizSessionIds = quizSessions.map((session) =>
        session._id.toString()
      );

      const quizResults = results.filter((result) =>
        quizSessionIds.includes(result.session.toString())
      );

      const participants = quizSessions.reduce(
        (total, session) => total + session.players.length,
        0
      );

      const scoreSum = quizResults.reduce(
        (total, result) => total + result.totalScore,
        0
      );

      return {
        quizId: quiz._id,
        title: quiz.title,
        sessionsHosted: quizSessions.length,
        participants,
        averageScore: quizResults.length
          ? Number((scoreSum / quizResults.length).toFixed(2))
          : 0,
      };
    });

    res.status(200).json({
      analytics: {
        totalQuizzes: quizzes.length,
        totalSessions: sessions.length,
        totalParticipants,
        averageScore,
        totalResults: results.length,
      },
      quizAnalytics,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createQuiz,
  getMyQuizzes,
  updateQuiz,
  deleteQuiz,
  getHostAnalytics,
};