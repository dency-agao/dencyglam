const express = require('express');
const multer = require("multer");
const path = require("path");
const bcrypt = require("bcrypt");
const db = require("./config/db"); // Ensure this points to your database configuration file
const cors = require('cors');
require('dotenv').config();

const app = express();

// Middleware
app.use(express.json());
app.use(cors());



// Routes
const authRoutes = require('./routes/auth');
app.use('/api/auth', authRoutes);
// **Multer for Profile Picture Upload**
const storage = multer.diskStorage({
    destination: "./uploads/",
    filename: (req, file, cb) => {
        cb(null, file.fieldname + "-" + Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage: storage });

/* ==========================
   1️⃣ CREATE USER PROFILE
   ========================== */
app.post("/profile/create", (req, res) => {
    const { userId, first_name, last_name, username, email } = req.body;

    const sql = "UPDATE users SET first_name = ?, last_name = ?, username = ?, email = ? WHERE id = ?";
    db.query(sql, [first_name, last_name, username, email, userId], (err, result) => {
        if (err) {
            console.error("❌ Database error:", err);
            return res.status(500).json({ error: "Database error" });
        }
        res.json({ message: "✅ Profile created/updated successfully" });
    });
});

/* ==========================
   2️⃣ UPDATE PROFILE DETAILS
   ========================== */
app.put("/profile/update", (req, res) => {
    const { userId, first_name, last_name, username, email } = req.body;

    const sql = "UPDATE users SET first_name = ?, last_name = ?, username = ?, email = ? WHERE id = ?";
    db.query(sql, [first_name, last_name, username, email, userId], (err, result) => {
        if (err) {
            console.error("❌ Database error:", err);
            return res.status(500).json({ error: "Database error" });
        }
        res.json({ message: "✅ Profile updated successfully" });
    });
});

/* ==========================
   3️⃣ CHANGE PASSWORD
   ========================== */
app.put("/profile/change-password", async (req, res) => {
    const { userId, oldPassword, newPassword } = req.body;

    db.query("SELECT password FROM users WHERE id = ?", [userId], async (err, results) => {
        if (err) return res.status(500).json({ error: "Database error" });

        if (results.length === 0) return res.status(404).json({ error: "User not found" });

        const user = results[0];
        const isMatch = await bcrypt.compare(oldPassword, user.password);
        if (!isMatch) return res.status(401).json({ error: "❌ Old password is incorrect" });

        const hashedPassword = await bcrypt.hash(newPassword, 10);
        db.query("UPDATE users SET password = ? WHERE id = ?", [hashedPassword, userId], (err) => {
            if (err) return res.status(500).json({ error: "Database error" });
            res.json({ message: "✅ Password updated successfully" });
        });
    });
});

/* ==========================
   4️⃣ UPLOAD PROFILE PICTURE
   ========================== */
app.post("/profile/upload-picture", upload.single("profile_picture"), (req, res) => {
    const { userId } = req.body;
    const profilePicturePath = `/uploads/${req.file.filename}`;

    const sql = "UPDATE users SET profile_picture = ? WHERE id = ?";
    db.query(sql, [profilePicturePath, userId], (err, result) => {
        if (err) {
            console.error("❌ Database error:", err);
            return res.status(500).json({ error: "Database error" });
        }
        res.json({ message: "✅ Profile picture updated successfully", profile_picture: profilePicturePath });
    });
});

app.get("/profile/get-picture", (req, res) => {
    const { userId } = req.query;
    const sql = "SELECT profile_picture FROM users WHERE id = ?";
    
    db.query(sql, [userId], (err, result) => {
        if (err) return res.status(500).json({ error: "Database error" });

        if (result.length > 0) {
            res.json({ profile_picture: result[0].profile_picture });
        } else {
            res.status(404).json({ error: "User not found" });
        }
    });
});


// Start Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});
