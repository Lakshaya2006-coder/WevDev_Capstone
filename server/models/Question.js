const mongoose = require("mongoose");

const questionSchema = new mongoose.Schema(
  {
    quiz: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Quiz",
      required: true,
    },

    questionText: {
      type: String,
      required: true,
      trim: true,
    },

    options: {
      type: [String],
      required: true,
      validate: {
        validator: (arr) => arr.length >= 2,
        message: "A question must have at least two options",
      },
    },

    correctAnswer: {
      type: Number,
      required: true,
    },

    points: {
      type: Number,
      default: 10,
      min: 0,
    },

    timeLimit: {
      type: Number,
      default: 20,
      min: 5,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Question", questionSchema);