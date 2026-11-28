const Session = require("../models/Session");
const Quiz = require("../models/Quiz");
const Question = require("../models/Question");
const Result = require("../models/Result");
const crypto = require("crypto");

const generateJoinCode = () => {
  return crypto.randomInt(100000, 1000000).toString();
};

// CREATE SESSION
const createSession = async (req, res, next) => {
  try {
    const { quizId } = req.body;

    const quiz = await Quiz.findOne({
      _id: quizId,
      host: req.user.id,
    });

    if (!quiz) {
      return res.status(404).json({ message: "Quiz not found" });
    }

    const questionCount = await Question.countDocuments({ quiz: quizId });

    if (!questionCount) {
      return res.status(400).json({
        message: "Add at least one question before starting",
      });
    }

    let joinCode;
    let codeExists = true;

    while (codeExists) {
      joinCode = generateJoinCode();
      codeExists = await Session.exists({ joinCode });
    }

    const session = await Session.create({
      quiz: quizId,
      host: req.user.id,
      joinCode,
    });

    res.status(201).json({
      message: "Quiz session created successfully",
      session,
    });
  } catch (error) {
    next(error);
  }
};

// PLAYER JOINS SESSION
const joinSession = async (req, res, next) => {
  try {
    const { joinCode } = req.body;

    if (!joinCode) {
      return res.status(400).json({
        message: "Joining code is required",
      });
    }

    const session = await Session.findOne({
      joinCode: String(joinCode).trim(),
    });

    if (!session) {
      return res.status(404).json({
        message: "Invalid joining code",
      });
    }

    if (session.status !== "waiting") {
      return res.status(400).json({
        message: "This session is not accepting players",
      });
    }

    if (session.host.toString() === req.user.id) {
      return res.status(400).json({
        message: "Host cannot join as a player",
      });
    }

    const alreadyJoined = session.players.some(
      (id) => id.toString() === req.user.id
    );

    if (!alreadyJoined) {
      session.players.push(req.user.id);
      await session.save();
    }

    res.status(200).json({
      message: "Joined quiz session successfully",
      sessionId: session._id,
      quizId: session.quiz,
    });
  } catch (error) {
    next(error);
  }
};

// GET SESSION STATUS
const getSessionStatus = async (req, res, next) => {
  try {
    const session = await Session.findById(req.params.sessionId);

    if (!session) {
      return res.status(404).json({
        message: "Session not found",
      });
    }

    const isHost = session.host.toString() === req.user.id;

    const isPlayer = session.players.some(
      (id) => id.toString() === req.user.id
    );

    if (!isHost && !isPlayer) {
      return res.status(403).json({
        message: "You are not a participant in this session",
      });
    }

    const quiz = await Quiz.findById(session.quiz).select("title");

    res.status(200).json({
      sessionId: session._id,
      status: session.status,
      currentQuestionIndex: session.currentQuestionIndex,
      playerCount: session.players.length,
      quizTitle: quiz ? quiz.title : "Quiz",
    });
  } catch (error) {
    next(error);
  }
};

// START SESSION
const startSession = async (req, res, next) => {
  try {
    const session = await Session.findOne({
      _id: req.params.sessionId,
      host: req.user.id,
    });

    if (!session) {
      return res.status(404).json({
        message: "Session not found",
      });
    }

    if (session.status !== "waiting") {
      return res.status(400).json({
        message: "Session cannot be started",
      });
    }

    session.status = "active";
    session.startedAt = new Date();
    session.questionStartedAt = new Date();
    session.currentQuestionIndex = 0;

    await session.save();

    const io = req.app.get("io");

    io?.to(`session-${session._id}`).emit("questionUpdated", {
      status: session.status,
      currentQuestionIndex: session.currentQuestionIndex,
    });

    res.status(200).json({
      message: "Quiz started successfully",
      session,
    });
  } catch (error) {
    next(error);
  }
};

// GET CURRENT QUESTION
const getCurrentQuestion = async (req, res, next) => {
  try {
    const session = await Session.findById(req.params.sessionId);

    if (!session) {
      return res.status(404).json({
        message: "Session not found",
      });
    }

    const isHost = session.host.toString() === req.user.id;

    const isPlayer = session.players.some(
      (id) => id.toString() === req.user.id
    );

    if (!isHost && !isPlayer) {
      return res.status(403).json({
        message: "Not a session participant",
      });
    }

    if (session.status !== "active") {
      return res.status(400).json({
        message: "Quiz is not active",
      });
    }

    const questions = await Question.find({
      quiz: session.quiz,
    }).sort({ createdAt: 1, _id: 1 });

    const question = questions[session.currentQuestionIndex];

    if (!question) {
      return res.status(404).json({
        message: "Question not found",
      });
    }

    const startTime = session.questionStartedAt;

    const deadline = startTime
      ? new Date(startTime).getTime() + question.timeLimit * 1000
      : 0;

    const remainingTime = Math.max(
      0,
      Math.ceil((deadline - Date.now()) / 1000)
    );

    res.status(200).json({
      question: {
        id: question._id,
        questionText: question.questionText,
        options: question.options,
        points: question.points,
        timeLimit: question.timeLimit,
        remainingTime,
      },
      questionNumber: session.currentQuestionIndex + 1,
      totalQuestions: questions.length,
    });
  } catch (error) {
    next(error);
  }
};

// SUBMIT ANSWER
const submitAnswer = async (req, res, next) => {
  try {
    const { selectedAnswer } = req.body;
    const { sessionId } = req.params;

    if (!Number.isInteger(selectedAnswer) || selectedAnswer < 0) {
      return res.status(400).json({
        message: "A valid option index is required",
      });
    }

    const session = await Session.findById(sessionId);

    if (!session || session.status !== "active") {
      return res.status(400).json({
        message: "Session not found or not active",
      });
    }

    const isPlayer = session.players.some(
      (id) => id.toString() === req.user.id
    );

    if (!isPlayer) {
      return res.status(403).json({
        message: "Only joined players can submit answers",
      });
    }

    const questions = await Question.find({
      quiz: session.quiz,
    }).sort({ createdAt: 1, _id: 1 });

    const question = questions[session.currentQuestionIndex];

    if (!question) {
      return res.status(404).json({
        message: "Question not found",
      });
    }

    if (selectedAnswer >= question.options.length) {
      return res.status(400).json({
        message: "Selected option does not exist",
      });
    }

    // SERVER-SIDE TIMER VALIDATION
    if (!session.questionStartedAt) {
      return res.status(400).json({
        message: "Question timer has not been initialized",
      });
    }

    const deadline =
      new Date(session.questionStartedAt).getTime() +
      question.timeLimit * 1000;

    if (Date.now() > deadline) {
      return res.status(400).json({
        message: "Time is up! Answer submission is closed.",
      });
    }

    let result = await Result.findOne({
      session: sessionId,
      player: req.user.id,
    });

    if (!result) {
      result = await Result.create({
        session: sessionId,
        quiz: session.quiz,
        player: req.user.id,
      });
    }

    const alreadyAnswered = result.answers.some(
      (answer) =>
        answer.question.toString() === question._id.toString()
    );

    if (alreadyAnswered) {
      return res.status(409).json({
        message: "You have already answered this question",
      });
    }

    const isCorrect = selectedAnswer === question.correctAnswer;
    const pointsEarned = isCorrect ? question.points : 0;

    result.answers.push({
      question: question._id,
      selectedAnswer,
      isCorrect,
      pointsEarned,
    });

    result.totalScore += pointsEarned;

    await result.save();

    // GET UPDATED LEADERBOARD
    const results = await Result.find({
      session: sessionId,
    })
      .populate("player", "name")
      .sort({ totalScore: -1, updatedAt: 1 });

    const leaderboard = results.map((item, index) => ({
      rank: index + 1,
      playerName: item.player?.name || "Player",
      score: item.totalScore,
    }));

    // BROADCAST UPDATED LEADERBOARD
    const io = req.app.get("io");

    io?.to(`session-${sessionId}`).emit("leaderboardUpdated", {
      leaderboard,
    });

    res.status(200).json({
      message: "Answer submitted successfully",
      isCorrect,
      pointsEarned,
      totalScore: result.totalScore,
    });
  } catch (error) {
    next(error);
  }
};

// HOST MOVES TO NEXT QUESTION
const nextQuestion = async (req, res, next) => {
  try {
    const session = await Session.findOne({
      _id: req.params.sessionId,
      host: req.user.id,
    });

    if (!session) {
      return res.status(404).json({
        message: "Session not found",
      });
    }

    if (session.status !== "active") {
      return res.status(400).json({
        message: "Session is not active",
      });
    }

    const totalQuestions = await Question.countDocuments({
      quiz: session.quiz,
    });

    const io = req.app.get("io");

    if (session.currentQuestionIndex + 1 >= totalQuestions) {
      session.status = "completed";
      session.endedAt = new Date();

      await session.save();

      io?.to(`session-${session._id}`).emit("sessionCompleted", {
        status: "completed",
      });

      return res.status(200).json({
        message: "Quiz completed successfully",
        status: session.status,
      });
    }

    session.currentQuestionIndex += 1;

    // RESET TIMER FOR THE NEXT QUESTION
    session.questionStartedAt = new Date();

    await session.save();

    io?.to(`session-${session._id}`).emit("questionUpdated", {
      status: session.status,
      currentQuestionIndex: session.currentQuestionIndex,
    });

    res.status(200).json({
      message: "Next question started",
      currentQuestionIndex: session.currentQuestionIndex,
    });
  } catch (error) {
    next(error);
  }
};

// HOST ENDS SESSION
const endSession = async (req, res, next) => {
  try {
    const session = await Session.findOne({
      _id: req.params.sessionId,
      host: req.user.id,
    });

    if (!session) {
      return res.status(404).json({
        message: "Session not found",
      });
    }

    if (session.status === "completed") {
      return res.status(400).json({
        message: "Quiz already completed",
      });
    }

    session.status = "completed";
    session.endedAt = new Date();

    await session.save();

    const io = req.app.get("io");

    io?.to(`session-${session._id}`).emit("sessionCompleted", {
      status: "completed",
    });

    res.status(200).json({
      message: "Quiz ended successfully",
      status: session.status,
    });
  } catch (error) {
    next(error);
  }
};

// GET LEADERBOARD
const getLeaderboard = async (req, res, next) => {
  try {
    const session = await Session.findById(req.params.sessionId);

    if (!session) {
      return res.status(404).json({
        message: "Session not found",
      });
    }

    const isHost = session.host.toString() === req.user.id;

    const isPlayer = session.players.some(
      (id) => id.toString() === req.user.id
    );

    if (!isHost && !isPlayer) {
      return res.status(403).json({
        message: "Not a session participant",
      });
    }

    const results = await Result.find({
      session: session._id,
    })
      .populate("player", "name")
      .sort({ totalScore: -1, updatedAt: 1 });

    res.status(200).json({
      leaderboard: results.map((result, index) => ({
        rank: index + 1,
        playerName: result.player?.name || "Player",
        score: result.totalScore,
      })),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createSession,
  joinSession,
  getSessionStatus,
  startSession,
  getCurrentQuestion,
  submitAnswer,
  nextQuestion,
  endSession,
  getLeaderboard,
};