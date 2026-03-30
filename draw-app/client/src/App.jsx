import { useRef, useState, useEffect } from "react";
import { io } from "socket.io-client";

const socket = io("http://localhost:5000");

function App() {
  const canvasRef = useRef(null);

  const [isDrawing, setIsDrawing] = useState(false);
  const [gallery, setGallery] = useState([]);

  const [color, setColor] = useState("black");

  const words = ["cat", "house", "car", "tree", "dog"];

  const [prompt, setPrompt] = useState(
    words[Math.floor(Math.random() * words.length)]
  );

  const [guess, setGuess] = useState("");
  const [message, setMessage] = useState("");

  const [timeLeft, setTimeLeft] = useState(30);
  const [score, setScore] = useState(0);

  // 🎯 Multiplayer: receive drawing
  useEffect(() => {
    socket.on("draw", (data) => {
      const ctx = canvasRef.current.getContext("2d");

      ctx.strokeStyle = data.color;
      ctx.lineWidth = 4;
      ctx.lineCap = "round";

      ctx.lineTo(data.x, data.y);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(data.x, data.y);
    });

    socket.on("clear", () => {
      clearCanvas();
    });

    return () => {
      socket.off("draw");
      socket.off("clear");
    };
  }, []);

  // ✏️ Drawing
  const startDrawing = (e) => {
    setIsDrawing(true);

    const ctx = canvasRef.current.getContext("2d");
    ctx.beginPath();
    ctx.moveTo(e.nativeEvent.offsetX, e.nativeEvent.offsetY);
  };

  const stopDrawing = () => {
    setIsDrawing(false);
    const ctx = canvasRef.current.getContext("2d");
    ctx.beginPath();
  };

  const draw = (e) => {
    if (!isDrawing) return;

    const ctx = canvasRef.current.getContext("2d");

    const x = e.nativeEvent.offsetX;
    const y = e.nativeEvent.offsetY;

    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.lineCap = "round";

    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y);

    // 🔌 Send to others
    socket.emit("draw", { x, y, color });
  };

  // 🧹 Clear
  const clearCanvas = () => {
    const ctx = canvasRef.current.getContext("2d");
    ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
  };

  const handleClear = () => {
    clearCanvas();
    socket.emit("clear");
  };

  // 💾 Save
  const saveDrawing = async () => {
    const image = canvasRef.current.toDataURL("image/png");

    await fetch("http://localhost:5000/drawing", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ image }),
    });

    fetchDrawings();
  };

  const fetchDrawings = async () => {
    const res = await fetch("http://localhost:5000/drawings");
    const data = await res.json();
    setGallery(data);
  };

  useEffect(() => {
    fetchDrawings();
  }, []);

  // ⏱️ Timer
  useEffect(() => {
    if (timeLeft <= 0) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft]);

  // ⏰ New round
  useEffect(() => {
    if (timeLeft === 0) {
      setMessage("⏰ Time's up!");

      setTimeout(() => {
        const newWord = words[Math.floor(Math.random() * words.length)];
        setPrompt(newWord);
        setGuess("");
        setTimeLeft(30);
        setMessage("");
      }, 2000);
    }
  }, [timeLeft]);

  // 🎮 Guess
  const checkGuess = () => {
    if (guess.toLowerCase() === prompt.toLowerCase()) {
      setMessage("✅ Correct!");
      setScore((prev) => prev + 1);

      const newWord = words[Math.floor(Math.random() * words.length)];
      setPrompt(newWord);
      setGuess("");
      setTimeLeft(30);
    } else {
      setMessage("❌ Try again!");
    }
  };

  return (
    <div style={{ textAlign: "center" }}>
      <h1>🎮 Multiplayer Draw & Guess</h1>

      <h2>Draw: {prompt}</h2>
      <h3>⏱️ {timeLeft}s</h3>
      <h3>🏆 Score: {score}</h3>

      {/* 🎨 Color Picker */}
      <input
        type="color"
        value={color}
        onChange={(e) => setColor(e.target.value)}
      />

      {/* 🎨 Canvas */}
      <br />
      <canvas
        ref={canvasRef}
        width={500}
        height={400}
        style={{ border: "1px solid black" }}
        onMouseDown={startDrawing}
        onMouseMove={draw}
        onMouseUp={stopDrawing}
        onMouseLeave={stopDrawing}
      />

      <br />

      {/* Buttons */}
      <button onClick={handleClear}>Clear</button>
      <button onClick={saveDrawing}>Save</button>

      {/* Guess */}
      <h3>Guess:</h3>
      <input
        value={guess}
        onChange={(e) => setGuess(e.target.value)}
      />
      <button onClick={checkGuess}>Submit</button>

      <p>{message}</p>

      {/* Gallery */}
      <h2>🖼️ Gallery</h2>
      {gallery.map((item, i) => (
        <img key={i} src={item.image} width="200" />
      ))}
    </div>
  );
}

export default App;