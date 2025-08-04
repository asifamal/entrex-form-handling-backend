require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

// Mongoose Schema
const bookingSchema = new mongoose.Schema({
  fullName: String,
  phoneNumber: { type: String, unique: true, required: true },
  email: { type: String, unique: true, required: true },
  date: String,
  time: String,
  adults: Number,
  children: Number,
  message: String,
});

bookingSchema.index({ phoneNumber: 1 }, { unique: true });
bookingSchema.index({ email: 1 }, { unique: true });

const Booking = mongoose.model("Booking", bookingSchema);

mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => console.log("MongoDB connected"))
  .catch(err => console.error(err));

// Save booking
app.post("/api/bookings", async (req, res) => {
  try {
    const { phoneNumber, email } = req.body;

    // Optional: preliminary check (can be skipped if relying on unique index)
    const phoneExists = await Booking.findOne({ phoneNumber });
    if (phoneExists) {
      return res.status(400).json({ success: false, error: "Phone number already taken" });
    }

    const emailExists = await Booking.findOne({ email });
    if (emailExists) {
      return res.status(400).json({ success: false, error: "Email already taken" });
    }

    // Attempt to save booking
    const booking = new Booking(req.body);
    await booking.save();

    res.status(201).json({ success: true });
  } catch (error) {
    // Handle MongoDB duplicate key error (unique index enforcement)
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return res.status(400).json({
        success: false,
        error: `${field.charAt(0).toUpperCase() + field.slice(1)} already taken`,
      });
    }

    // Other errors
    res.status(400).json({ success: false, error: error.message });
  }
});



// Get all bookings
app.get("/api/bookings", async (req, res) => {
  try {
    const bookings = await Booking.find();
    res.status(200).json(bookings);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get("/", (req, res) => {
  res.send("Ride Booking Backend Running.");
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () =>
  console.log(`Server running on http://localhost:${PORT}`)
);