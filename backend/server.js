import express from "express";
import cors from "cors";
import { ethers } from "ethers";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import mongoose from "mongoose";

dotenv.config();

const app = express();
app.use(express.json());
app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  })
);

const MONGO_URI = process.env.MONGO_URI;
mongoose
  .connect(MONGO_URI)
  .then(() => console.log("✅ MongoDB connected"))
  .catch((err) => console.error("❌ MongoDB error:", err));

const userSchema = new mongoose.Schema({
  address: { type: String, unique: true },
  nonce: { type: String },
  lastLogin: { type: Date },
});
const User = mongoose.model("User", userSchema);

const JWT_SECRET = process.env.JWT_SECRET;

app.get("/api/auth/nonce", async (req, res) => {
  try {
    const { address } = req.query;
    if (!address) return res.status(400).json({ error: "Missing address" });

    const nonce = "Login nonce: " + Math.floor(Math.random() * 1000000);
    const user = await User.findOneAndUpdate(
      { address },
      { nonce },
      { upsert: true, new: true }
    );

    res.json({ nonce });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

app.post("/api/auth/verify", async (req, res) => {
  try {
    const { address, signature } = req.body;
    const user = await User.findOne({ address });
    if (!user || !user.nonce)
      return res.status(400).json({ error: "User not found or missing nonce" });

    const recovered = ethers.verifyMessage(user.nonce, signature);
    if (recovered.toLowerCase() !== address.toLowerCase()) {
      return res.status(400).json({ error: "Signature verification failed" });
    }

    user.nonce = Math.random().toString(36).substring(2);
    user.lastLogin = new Date();
    await user.save();

    const token = jwt.sign({ address }, JWT_SECRET, { expiresIn: "1d" });
    res.json({ token });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

app.get("/api/auth/authenticate", async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader)
      return res.status(403).json({ error: "No token provided" });

    const token = authHeader.split(" ")[1];
    const data = jwt.verify(token, JWT_SECRET);
    return res.json({ address: data.address });
  } catch (err) {
    return res.status(403).json({ error: "Invalid or expired token" });
  }
});

app.post("/api/auth/logout", (req, res) => {
  res.status(200).json({ message: "Logged out successfully" });
});

const PORT = process.env.PORT || 5050;
app.listen(PORT, () => {
  console.log(`Auth backend listening on http://localhost:${PORT}`);
});
