const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const nodemailer = require("nodemailer");
const crypto = require("crypto");

const User = require("./models/User");

const app = express();

app.use(cors());
app.use(express.json());


// ✅ MongoDB Atlas connection (FIXED)
mongoose.connect(process.env.MONGO_URI)
.then(() => console.log("MongoDB connected"))
.catch(err => console.log(err));


// ✅ Email transporter
const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: "gangothrigangu514@gmail.com",
        pass: "rbli gwxw dddx ylpr"
    }
});



/* ================= USER AUTH ================= */


// SEND OTP
app.post("/send-otp", async (req, res) => {

    try {

        const { email } = req.body;

        const otp = crypto.randomInt(100000, 999999).toString();

        let user = await User.findOne({ email });

        if (!user)
            user = new User({ email });

        user.otp = otp;
        user.otpExpires = new Date(Date.now() + 5 * 60000);

        await user.save();

        await transporter.sendMail({
            from: "gangothrigangu514@gmail.com",
            to: email,
            subject: "ShadowFox OTP",
            text: `Your OTP is ${otp}`
        });

        res.send("OTP sent");

    } catch (err) {

        console.log(err);
        res.status(500).send("OTP Error");

    }

});



// VERIFY OTP
app.post("/verify-otp", async (req, res) => {

    try {

        const { email, otp } = req.body;

        const user = await User.findOne({ email });

        if (!user)
            return res.send("User not found");

        if (user.otp !== otp)
            return res.send("Invalid OTP");

        if (user.otpExpires < new Date())
            return res.send("OTP expired");

        user.isVerified = true;

        await user.save();

        res.send("Login successful");

    } catch {

        res.status(500).send("Verify error");

    }

});



// REGISTER
app.post("/register", async (req, res) => {

    try {

        const { email } = req.body;

        let user = await User.findOne({ email });

        if (user && user.isVerified)
            return res.send("Account exists");

        const otp = crypto.randomInt(100000, 999999).toString();

        if (!user)
            user = new User({ email });

        user.otp = otp;
        user.otpExpires = new Date(Date.now() + 5 * 60000);

        await user.save();

        await transporter.sendMail({

            from: "gangothrigangu514@gmail.com",
            to: email,
            subject: "Register OTP",
            text: `Your OTP is ${otp}`

        });

        res.send("OTP sent");

    } catch {

        res.status(500).send("Register error");

    }

});



/* ================= TASK MODEL ================= */


const taskSchema = new mongoose.Schema({

    email: String,
    title: String,

    completed: {
        type: Boolean,
        default: false
    },

    status: {
        type: String,
        default: "pending"
    },

    dueDate: String,
    priority: String,

    category: {
        type: String,
        default: "General"
    },

    createdAt: {
        type: Date,
        default: Date.now
    }

});


const Task = mongoose.model("Task", taskSchema);



/* ================= TASK ROUTES ================= */


// ADD TASK
app.post("/add-task", async (req, res) => {

    try {

        const { title, email, dueDate, priority, category } = req.body;

        const task = new Task({
            title,
            email,
            dueDate,
            priority,
            category
        });

        await task.save();

        res.send("Task added");

    } catch {

        res.status(500).send("Add error");

    }

});



// GET TASKS
app.get("/get-tasks/:email", async (req, res) => {

    try {

        const tasks = await Task.find({ email: req.params.email });

        res.json(tasks);

    } catch {

        res.status(500).send("Fetch error");

    }

});



// EDIT TASK
app.put("/edit-task/:id", async (req, res) => {

    try {

        const { title, dueDate, priority } = req.body;

        await Task.findByIdAndUpdate(req.params.id, {
            title,
            dueDate,
            priority
        });

        res.send("Task edited");

    } catch {

        res.status(500).send("Edit error");

    }

});



// UPDATE STATUS
app.put("/update-status/:id", async (req, res) => {

    try {

        const { status } = req.body;

        await Task.findByIdAndUpdate(req.params.id, {
            status,
            completed: status === "completed"
        });

        res.send("Status updated");

    } catch {

        res.status(500).send("Status error");

    }

});



// DELETE TASK
app.delete("/delete-task/:id", async (req, res) => {

    try {

        await Task.findByIdAndDelete(req.params.id);

        res.send("Deleted");

    } catch {

        res.status(500).send("Delete error");

    }

});



// TASK STATS
app.get("/task-stats/:email", async (req, res) => {

    try {

        const tasks = await Task.find({ email: req.params.email });

        const total = tasks.length;
        const completed = tasks.filter(t => t.completed).length;
        const progress = tasks.filter(t => t.status === "progress").length;

        const overdue = tasks.filter(t =>
            t.dueDate &&
            new Date(t.dueDate) < new Date() &&
            !t.completed
        ).length;

        res.json({
            total,
            completed,
            progress,
            overdue
        });

    } catch {

        res.status(500).send("Stats error");

    }

});



/* ================= SERVER ================= */


app.listen(5000, () => {

    console.log("Server running on port 5000");

});