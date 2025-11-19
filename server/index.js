const { MongoClient, ServerApiVersion } = require("mongodb");
const express = require("express");
const cors = require("cors");
const nodemailer = require("nodemailer");
const multer = require("multer"); // for audio upload
const fs = require("fs");
const path = require("path");

const uri =
  "mongodb+srv://manvi26:manvi08@expense-tracker.omm6w6c.mongodb.net/?retryWrites=true&w=majority&appName=Expense-Tracker";
const port = 5000;

const app = express();
app.use(cors());
app.use(express.json());

// Configure multer for audio uploads (max 100MB)
const upload = multer({
  limits: { fileSize: 100 * 1024 * 1024 }, // 100MB
  storage: multer.memoryStorage(),
});

// MongoDB client setup
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

// Temporary OTP store (in-memory)
let otpStore = {};

// ------------------ Utility Functions ------------------ //

// Send OTP via email
async function sendEmailOTP(email, otp) {
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: "tmanvi637@gmail.com", // replace with your Gmail
      pass: "sfhn kdsj sotj edrt", // use an app password (not your normal one)
    },
  });

  const mailOptions = {
    from: "Twiller tmanvi637@gmail.com",
    to: email,
    subject: "Your Twiller Audio Upload OTP",
    text: `Your OTP is ${otp}. It will expire in 5 minutes.`,
  };

  await transporter.sendMail(mailOptions);
}

// ------------------ Main Mongo Connection ------------------ //

async function run() {
  try {
    await client.connect();
    console.log("✅ Connected to MongoDB Atlas successfully");

    const db = client.db("database");
    const postcollection = db.collection("posts");
    const usercollection = db.collection("users");

    // ------------------ Normal Routes ------------------ //

    app.post("/register", async (req, res) => {
      try {
        const user = req.body;
        const result = await usercollection.insertOne(user);
        res.send(result);
      } catch (err) {
        res.status(500).send({ error: "Failed to register user" });
      }
    });

    app.get("/loggedinuser", async (req, res) => {
      const email = req.query.email;
      const user = await usercollection.find({ email }).toArray();
      res.send(user);
    });

    app.post("/post", async (req, res) => {
      try {
        const post = req.body;
        const result = await postcollection.insertOne(post);
        res.send(result);
      } catch (err) {
        res.status(500).send({ error: "Failed to create post" });
      }
    });

    app.get("/post", async (req, res) => {
      const post = (await postcollection.find().toArray()).reverse();
      res.send(post);
    });

    app.get("/userpost", async (req, res) => {
      const email = req.query.email;
      const post = (await postcollection.find({ email }).toArray()).reverse();
      res.send(post);
    });

    app.patch("/userupdate/:email", async (req, res) => {
      try {
        const filter = { email: req.params.email };
        const profile = req.body;
        const updateDoc = { $set: profile };
        const result = await usercollection.updateOne(filter, updateDoc, { upsert: true });
        res.send(result);
      } catch (err) {
        res.status(500).send({ error: "Failed to update user" });
      }
    });

    // ------------------ OTP Routes ------------------ //

    // Send OTP
    app.post("/send-otp", async (req, res) => {
      try {
        const { email } = req.body;
        if (!email) return res.status(400).send({ success: false, message: "Email required" });

        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        otpStore[email] = otp;

        await sendEmailOTP(email, otp);
        console.log(`OTP for ${email}: ${otp}`);

        setTimeout(() => delete otpStore[email], 5 * 60 * 1000); // expires in 5 mins

        res.send({ success: true, message: "OTP sent successfully!" });
      } catch (error) {
        console.error(error);
        res.status(500).send({ success: false, message: "Error sending OTP" });
      }
    });

    // Verify OTP
    app.post("/verify-otp", (req, res) => {
      const { email, otp } = req.body;
      if (!email || !otp)
        return res.status(400).send({ success: false, message: "Missing email or OTP" });

      if (otpStore[email] && otpStore[email] === otp) {
        delete otpStore[email];
        return res.send({ success: true, message: "OTP verified successfully!" });
      } else {
        return res.status(400).send({ success: false, message: "Invalid or expired OTP" });
      }
    });

    // ------------------ Audio Upload Route ------------------ //

    app.post("/upload-audio", upload.single("audio"), async (req, res) => {
      try {
        const { email, otpVerified } = req.body;
        const file = req.file;

        if (!otpVerified)
          return res.status(401).send({ success: false, message: "OTP not verified!" });

        if (!file) return res.status(400).send({ success: false, message: "No audio uploaded!" });

        // 🕒 Restrict time: Only allow between 2PM–7PM IST
        const currentIST = new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" });
        const hourIST = new Date(currentIST).getHours();
        if (hourIST < 14 || hourIST >= 19)
          return res.status(403).send({ success: false, message: "Audio uploads allowed only between 2PM–7PM IST" });

        // Check file size (handled by multer limits)
        if (file.size > 100 * 1024 * 1024)
          return res.status(400).send({ success: false, message: "File too large (max 100MB)" });

        // Optional: Save audio locally (for demo)
        const filePath = path.join(__dirname, "uploads", `${Date.now()}-${file.originalname}`);
        fs.writeFileSync(filePath, file.buffer);

        // Save post info in MongoDB
        const result = await postcollection.insertOne({
          email,
          audio: filePath,
          createdAt: new Date(),
        });

        res.send({ success: true, message: "Audio uploaded successfully", result });
      } catch (err) {
        console.error(err);
        res.status(500).send({ success: false, message: "Audio upload failed" });
      }
    });

    // Root route
    app.get("/", (req, res) => {
      res.send("🎵 Twiller backend is running with OTP & audio upload support 🚀");
    });

  } catch (error) {
    console.error("❌ Database connection failed:", error);
  }
}

run().catch(console.dir);

// Start server
app.listen(port, () => {
  console.log(`Twiller backend running on port ${port}`);
});
