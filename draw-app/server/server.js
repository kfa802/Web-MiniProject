const express = require("express");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);

// 🔌 Socket.IO setup
const io = new Server(server, {
  cors: {
    origin: "*",
  },
});

let drawings = [];

// 🖼️ REST API (gallery)
app.get("/drawings", (req, res) => {
  res.send(drawings);
});

app.post("/drawing", (req, res) => {
  const { image } = req.body;
  drawings.push({ image });

  res.send({ message: "Saved" });
});

// 🔌 Real-time drawing
io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  socket.on("draw", (data) => {
    socket.broadcast.emit("draw", data);
  });

  socket.on("clear", () => {
    socket.broadcast.emit("clear");
  });

  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
  });
});

server.listen(5000, () => {
  console.log("Server running on port 5000");
});