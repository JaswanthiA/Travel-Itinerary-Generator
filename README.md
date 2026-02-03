# Travel Itinerary Generator

A web app that collects trip details, generates a personalized day-by-day itinerary using AI, and sends it to the user’s email.

## Features

- **Form inputs**: Starting location, destination, number of days, budget, mode of travel (bus, train, flight, car), number of travelers, preferred language, email, and optional additional preferences.
- **AI itinerary**: Uses OpenAI to create a structured, day-by-day plan in the chosen language.
- **Email delivery**: Sends the generated itinerary to the provided email address via SMTP.

## Quick start

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment**

   Copy `.env.example` to `.env` and set:

   - **OPENAI_API_KEY** — from [OpenAI API keys](https://platform.openai.com/api-keys) (required for generation).
   - **SMTP_*** — your SMTP server (e.g. Gmail with an [App Password](https://support.google.com/accounts/answer/185833)).

   ```bash
   cp .env.example .env
   ```

3. **Run the server**

   ```bash
   npm start
   ```

4. **Open in browser**

   Go to [http://localhost:3000](http://localhost:3000), fill the form, and submit. The itinerary will be generated and emailed to the address you enter.

## Project structure

| File / folder | Purpose |
|---------------|--------|
| `index.html` | Frontend form (all required + optional fields) |
| `style.css` | Styles for the form and layout |
| `script.js` | Validation and API submission |
| `server.js` | Express API: AI generation + email |
| `.env` | Secrets (create from `.env.example`) |

## API

- **POST `/api/itinerary`**  
  Body (JSON): `startingLocation`, `destination`, `days`, `travelers`, `budget`, `mode`, `language`, `email`, and optional `preferences`.  
  Returns JSON with `success` and `message`. On success, the itinerary is sent to `email`.

## Using the frontend from another origin

If you serve the HTML from a different host/port, set the API base URL before the form loads, e.g. in `index.html`:

```html
<script>
  window.ITINERARY_API_BASE = "http://localhost:3000";
</script>
<script src="script.js"></script>
```

Then the form will send requests to `http://localhost:3000/api/itinerary`.

## Requirements

- Node.js 18+
- OpenAI API key
- SMTP credentials (Gmail, SendGrid, or any SMTP server)

## License

MIT
