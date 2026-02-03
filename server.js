/**
 * Travel Itinerary Generator — backend
 * POST /api/itinerary: accepts form data, generates itinerary with OpenAI, sends email.
 */

require("dotenv").config();
const express = require("express");
const cors = require("cors");
const OpenAI = require("openai").default;
const nodemailer = require("nodemailer");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors({ origin: true }));
app.use(express.json());

// Optional: serve frontend in production
app.use(express.static(__dirname));

const openai = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

const LANGUAGE_NAMES = {
  en: "English",
  es: "Spanish",
  fr: "French",
  de: "German",
  it: "Italian",
  pt: "Portuguese",
  hi: "Hindi",
  ja: "Japanese",
  zh: "Chinese",
  other: "Other",
};

const MODE_NAMES = {
  bus: "Bus",
  train: "Train",
  flight: "Flight",
  car: "Car",
};

function buildPrompt(payload) {
  const lang = LANGUAGE_NAMES[payload.language] || payload.language || "English";
  const mode = MODE_NAMES[payload.mode] || payload.mode || "travel";

  return `You are a travel planner. Generate a detailed, day-by-day itinerary in ${lang} for the following trip. Format the response in clear sections with headings. Use plain text (no markdown). Include practical tips, estimated costs where relevant, and realistic timing.

Trip details:
- Starting location: ${payload.startingLocation}
- Destination: ${payload.destination}
- Number of days: ${payload.days}
- Number of travelers: ${payload.travelers}
- Budget: ${payload.budget}
- Mode of travel: ${mode}
${payload.preferences ? `- Additional preferences: ${payload.preferences}` : ""}

Structure the itinerary as:
1. Brief overview (2–3 sentences)
2. Day 1, Day 2, ... for each day: suggested activities, meals, transport tips, and budget-friendly options where possible
3. A short "Practical tips" section (what to pack, local customs, booking tips)
4. Estimated budget breakdown if possible

Keep the tone helpful and practical. Write in ${lang}.`;
}

async function generateItinerary(payload) {
  if (!openai) {
    throw new Error("OPENAI_API_KEY is not set. Add it to .env to generate itineraries.");
  }

  const prompt = buildPrompt(payload);

  const completion = await openai.chat.completions.create({
    model: process.env.OPENAI_MODEL || "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: "You are a professional travel planner. Respond only with the itinerary text, no meta commentary.",
      },
      { role: "user", content: prompt },
    ],
    max_tokens: 2000,
    temperature: 0.7,
  });

  const text = completion.choices?.[0]?.message?.content;
  if (!text) throw new Error("No itinerary text returned from AI.");
  return text.trim();
}

function getTransporter() {
  const host = process.env.SMTP_HOST;
  const port = process.env.SMTP_PORT;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const secure = process.env.SMTP_SECURE === "true";

  if (!host || !user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    host,
    port: port ? parseInt(port, 10) : 587,
    secure: !!secure,
    auth: { user, pass },
  });
}

async function sendEmail(to, subject, text) {
  const transporter = getTransporter();
  if (!transporter) {
    throw new Error(
      "Email is not configured. Set SMTP_HOST, SMTP_USER, and SMTP_PASS in .env."
    );
  }

  const from = process.env.SMTP_FROM || process.env.SMTP_USER;

  await transporter.sendMail({
    from,
    to,
    subject,
    text,
  });
}

function validatePayload(body) {
  const required = [
    "startingLocation",
    "destination",
    "days",
    "travelers",
    "budget",
    "mode",
    "language",
    "email",
  ];
  for (const key of required) {
    if (body[key] === undefined || body[key] === null || String(body[key]).trim() === "") {
      return { valid: false, message: `Missing or empty: ${key}` };
    }
  }
  const days = parseInt(body.days, 10);
  const travelers = parseInt(body.travelers, 10);
  if (!(days >= 1 && days <= 365)) {
    return { valid: false, message: "days must be between 1 and 365" };
  }
  if (!(travelers >= 1 && travelers <= 99)) {
    return { valid: false, message: "travelers must be between 1 and 99" };
  }
  return { valid: true };
}

app.post("/api/itinerary", async (req, res) => {
  try {
    const validation = validatePayload(req.body);
    if (!validation.valid) {
      return res.status(400).json({ message: validation.message });
    }

    const payload = {
      startingLocation: String(req.body.startingLocation).trim(),
      destination: String(req.body.destination).trim(),
      days: parseInt(req.body.days, 10),
      travelers: parseInt(req.body.travelers, 10),
      budget: String(req.body.budget).trim(),
      mode: String(req.body.mode).trim(),
      language: String(req.body.language).trim(),
      email: String(req.body.email).trim(),
      preferences: req.body.preferences ? String(req.body.preferences).trim() : undefined,
    };

    const itineraryText = await generateItinerary(payload);

    const subject = `Your trip: ${payload.startingLocation} → ${payload.destination} (${payload.days} days)`;
    await sendEmail(payload.email, subject, itineraryText);

    res.status(200).json({
      success: true,
      message: `Your itinerary has been generated and sent to ${payload.email}.`,
    });
  } catch (err) {
    console.error("Itinerary error:", err);
    const message = err.message || "Failed to generate or send itinerary.";
    res.status(500).json({ success: false, message });
  }
});

app.listen(PORT, () => {
  console.log(`Travel Itinerary API running at http://localhost:${PORT}`);
  if (!process.env.OPENAI_API_KEY) {
    console.warn("Warning: OPENAI_API_KEY not set. Itinerary generation will fail.");
  }
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER) {
    console.warn("Warning: SMTP not configured. Email delivery will fail.");
  }
});
