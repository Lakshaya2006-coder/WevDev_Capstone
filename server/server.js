const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");

dotenv.config();

const connectDB = require("./config/db");
const socketAuth = require("./middleware/socketAuth");

const authRoutes = require("./routes/authRoutes");
const quizRoutes = require("./routes/quizRoutes");
const questionRoutes = require("./routes/questionRoutes");
const sessionRoutes = require("./routes/sessionRoutes");

const { notFound, errorHandler } = require("./middleware/errorMiddleware");

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"],
  },
});

// Authenticate every socket connection
io.use(socketAuth);

// Make Socket.IO available in controllers
app.set("io", io);

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/quizzes", quizRoutes);
app.use("/api/questions", questionRoutes);
app.use("/api/sessions", sessionRoutes);

app.get("/", (req, res) => {
  res.send("Welcome to QuizArena API!");
});

io.on("connection", (socket) => {
  console.log("Authenticated user connected:", socket.user.id);

  socket.on("joinSession", async (sessionId) => {
    try {
      if (
        typeof sessionId !== "string" ||
        !/^[a-f\d]{24}$/i.test(sessionId)
      ) {
        return;
      }

      const Session = require("./models/Session");

      const session = await Session.findById(sessionId);

      if (!session) return;

      const isHost = session.host.toString() === socket.user.id;
      const isPlayer = session.players.some(
        (player) => player.toString() === socket.user.id
      );

      if (!isHost && !isPlayer) return;

      socket.join(`session-${sessionId}`);
    } catch (error) {
      console.error("Socket session error:", error.message);
    }
  });

  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
  });
});

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();

  server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
};

startServer();