(function () {
  "use strict";

  const WEBHOOK_URL = "https://jaswanthi03.app.n8n.cloud/webhook/384182ed-58c6-4b76-9523-455af890a668";

  const form = document.getElementById("itinerary-form");
  const submitBtn = document.getElementById("submit-btn");
  const messageEl = document.getElementById("message");
  const messageEmailSent = document.getElementById("message-email-sent");
  const messageEmailNotSent = document.getElementById("message-email-not-sent");
  const messageConnectionError = document.getElementById("message-connection-error");

  const fields = {
    startingLocation: { id: "starting-location", errId: "err-starting-location" },
    destination: { id: "destination", errId: "err-destination" },
    days: { id: "days", errId: "err-days" },
    travelers: { id: "travelers", errId: "err-travelers" },
    budget: { id: "budget", errId: "err-budget" },
    mode: { id: "mode", errId: "err-mode" },
    language: { id: "language", errId: "err-language" },
    email: { id: "email", errId: "err-email" },
  };

  function getField(name) {
    const cfg = fields[name];
    return cfg ? document.getElementById(cfg.id) : null;
  }

  function getErrorEl(name) {
    const cfg = fields[name];
    return cfg ? document.getElementById(cfg.errId) : null;
  }

  function setError(name, text) {
    const el = getField(name);
    const errEl = getErrorEl(name);
    if (el) el.classList.toggle("error", !!text);
    if (errEl) errEl.textContent = text || "";
  }

  function clearAllErrors() {
    Object.keys(fields).forEach(function (name) {
      setError(name, "");
    });
  }

  function showMessage(text, type) {
    messageEl.textContent = text;
    messageEl.className = "message " + (type === "success" ? "success" : "error");
    messageEl.hidden = false;
  }

  function hideAllMessages() {
    messageEl.hidden = true;
    messageEl.className = "message";
    if (messageEmailSent) { messageEmailSent.classList.add("hidden"); messageEmailSent.hidden = true; }
    if (messageEmailNotSent) { messageEmailNotSent.classList.add("hidden"); messageEmailNotSent.hidden = true; }
    if (messageConnectionError) { messageConnectionError.classList.add("hidden"); messageConnectionError.hidden = true; }
  }

  function showEmailSent(detail) {
    hideAllMessages();
    if (messageEmailSent) {
      messageEmailSent.textContent = detail || "Email sent. Your itinerary has been generated and sent to your inbox.";
      messageEmailSent.classList.remove("hidden");
      messageEmailSent.hidden = false;
    }
  }

  function showEmailNotSent(detail) {
    hideAllMessages();
    if (messageEmailNotSent) {
      messageEmailNotSent.textContent = "Email not sent. " + (detail || "Please try again or check your details.");
      messageEmailNotSent.classList.remove("hidden");
      messageEmailNotSent.hidden = false;
    } else {
      showMessage("Email not sent. " + (detail || "Please try again."), "error");
    }
  }

  function showConnectionError() {
    hideAllMessages();
    if (messageConnectionError) {
      messageConnectionError.classList.remove("hidden");
      messageConnectionError.hidden = false;
    } else {
      showMessage("Unable to connect to the server. Please make sure the backend server is running.", "error");
    }
  }

  function hideMessage() {
    hideAllMessages();
  }

  function setLoading(loading) {
    submitBtn.disabled = loading;
    submitBtn.classList.toggle("loading", loading);
  }

  function validate() {
    clearAllErrors();
    let valid = true;

    const start = (getField("startingLocation") || {}).value.trim();
    if (!start) {
      setError("startingLocation", "Starting location is required.");
      valid = false;
    }

    const dest = (getField("destination") || {}).value.trim();
    if (!dest) {
      setError("destination", "Destination is required.");
      valid = false;
    }

    const daysNum = parseInt((getField("days") || {}).value, 10);
    if (!(daysNum >= 1 && daysNum <= 365)) {
      setError("days", "Please enter a number of days between 1 and 365.");
      valid = false;
    }

    const travelersNum = parseInt((getField("travelers") || {}).value, 10);
    if (!(travelersNum >= 1 && travelersNum <= 99)) {
      setError("travelers", "Please enter number of travelers (1–99).");
      valid = false;
    }

    const budgetVal = (getField("budget") || {}).value.trim();
    if (!budgetVal) {
      setError("budget", "Budget is required.");
      valid = false;
    }

    const modeVal = (getField("mode") || {}).value;
    if (!modeVal) {
      setError("mode", "Please select a mode of travel.");
      valid = false;
    }

    const langVal = (getField("language") || {}).value;
    if (!langVal) {
      setError("language", "Please select a preferred language.");
      valid = false;
    }

    const emailVal = (getField("email") || {}).value.trim();
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailVal) {
      setError("email", "Email address is required.");
      valid = false;
    } else if (!emailRe.test(emailVal)) {
      setError("email", "Please enter a valid email address.");
      valid = false;
    }

    return valid;
  }

  function getPayload() {
    var prefsEl = document.getElementById("preferences");
    var prefs = (prefsEl && prefsEl.value) ? prefsEl.value.trim() : "";
    return {
      startingLocation: (getField("startingLocation") || {}).value.trim(),
      destination: (getField("destination") || {}).value.trim(),
      days: parseInt((getField("days") || {}).value, 10),
      travelers: parseInt((getField("travelers") || {}).value, 10),
      budget: (getField("budget") || {}).value.trim(),
      mode: (getField("mode") || {}).value,
      language: (getField("language") || {}).value,
      email: (getField("email") || {}).value.trim(),
      preferences: prefs || undefined,
    };
  }

  function getSubmitUrl() {
    if (typeof window.ITINERARY_WEBHOOK_URL === "string" && window.ITINERARY_WEBHOOK_URL) {
      return window.ITINERARY_WEBHOOK_URL.replace(/\/$/, "");
    }
    if (typeof window.ITINERARY_API_BASE === "string" && window.ITINERARY_API_BASE) {
      return window.ITINERARY_API_BASE.replace(/\/$/, "") + "/api/itinerary";
    }
    return WEBHOOK_URL;
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    hideMessage();

    if (!validate()) {
      showMessage("Please fix the errors above and try again.", "error");
      return;
    }

    const payload = getPayload();
    const url = getSubmitUrl();

    setLoading(true);

    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
      .then(function (res) {
        var contentType = res.headers.get("Content-Type") || "";
        var isJson = contentType.indexOf("application/json") !== -1;
        if (!res.ok) {
          if (isJson) {
            return res.json().then(function (data) {
              throw new Error(data.message || data.error || "Request failed.");
            });
          }
          throw new Error("Request failed.");
        }
        if (!isJson) return {};
        return res.json().then(function (data) { return data; }).catch(function () { return {}; });
      })
      .then(function (data) {
        showEmailSent();
        form.reset();
        clearAllErrors();
      })
      .catch(function (err) {
        if (err.name === "TypeError" && (err.message === "Failed to fetch" || err.message === "Load failed")) {
          showConnectionError();
        } else {
          showEmailNotSent();
        }
      })
      .finally(function () {
        setLoading(false);
      });
  });
})();
