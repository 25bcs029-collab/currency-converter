// contact.js  –  the Contact page: sends the form as an email
// A website can't send email by itself (that needs a server, which this
// project doesn't use). So the form is handed to a free "form to email"
// service, which delivers it to CONTACT_EMAIL. Two services are supported:
//
//   1. FormSubmit.co  (default, no account)
//      ONE-TIME SETUP: the first time the form is used, FormSubmit emails an
//      "activate this form" link to CONTACT_EMAIL. Click it once (check the
//      spam folder). After that every message arrives normally.
//
//   2. Web3Forms.com  (optional, more reliable if FormSubmit gives trouble)
//      Go to web3forms.com, type CONTACT_EMAIL, and they email you an
//      "access key". Paste it into WEB3FORMS_KEY below. No activation click.
//
// If sending fails, the page says WHY and offers a button that opens the
// visitor's own email app with the message already written.

const CONTACT_EMAIL = "25bcs029@kgcas.com";   // where the messages go
const WEB3FORMS_KEY = "";                      // optional – see option 2 above

const form = document.getElementById("contact-form");
const sendBtn = document.getElementById("send-btn");
const statusEl = document.getElementById("form-status");
const mailtoBtn = document.getElementById("mailto-btn");

const fields = {
  name: document.getElementById("c-name"),
  email: document.getElementById("c-email"),
  subject: document.getElementById("c-subject"),
  message: document.getElementById("c-message"),
};

// keep the address on the page in sync with CONTACT_EMAIL (one place to change)
const emailLink = document.getElementById("email-link");
emailLink.href = `mailto:${CONTACT_EMAIL}`;
emailLink.textContent = CONTACT_EMAIL;

// Show or clear the red message under one field
function setFieldError(field, message) {
  const error = document.getElementById(field.id + "-error");
  error.hidden = !message;
  error.textContent = message || "";
  field.setAttribute("aria-invalid", message ? "true" : "false");
}

// Check every field. Returns true when the form is OK to send.
function validate() {
  let firstBad = null;
  const check = (field, message) => {
    setFieldError(field, message);
    if (message && !firstBad) firstBad = field;
  };

  const name = fields.name.value.trim();
  const email = fields.email.value.trim();
  const message = fields.message.value.trim();

  check(fields.name, name.length < 2 ? "Please enter your name." : "");
  check(fields.email, !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? "Please enter a valid email address." : "");
  check(fields.message, message.length < 10 ? "Please write at least 10 characters." : "");

  if (firstBad) firstBad.focus();
  return !firstBad;
}

// kind: "success" | "failure" | "info" | "" (hides it)
function showStatus(kind, text) {
  statusEl.className = `form-status ${kind}`;
  statusEl.textContent = text;
  statusEl.hidden = !text;
}

// A link that opens the visitor's own email app with everything filled in
function showMailtoFallback(details) {
  const body = `${details.message}\n\n— ${details.name} (${details.email})`;
  mailtoBtn.href =
    `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Lilac Exchange: " + (details.subject || "new message"))}` +
    `&body=${encodeURIComponent(body)}`;
  mailtoBtn.hidden = false;
}

// Build the request for whichever service is switched on
function buildRequest(details) {
  const subject = `Lilac Exchange: ${details.subject || "new message"}`;
  if (WEB3FORMS_KEY) {
    return {
      url: "https://api.web3forms.com/submit",
      body: { access_key: WEB3FORMS_KEY, name: details.name, email: details.email, subject, message: details.message },
    };
  }
  return {
    url: `https://formsubmit.co/ajax/${CONTACT_EMAIL}`,
    body: {
      name: details.name,
      email: details.email,            // FormSubmit uses this as the reply-to address
      subject: details.subject,
      message: details.message,
      _subject: subject,
      _template: "table",
      _captcha: "false",
    },
  };
}

// Send it. Returns { status: "sent" | "activation" | "refused" | "network", message }
async function postMessage(details) {
  const request = buildRequest(details);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(request.url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(request.body),
      signal: controller.signal,
    });
    let data = {};
    try { data = await response.json(); } catch (error) { /* the answer was not JSON */ }

    const serverText = String(data.message || "");
    const success = data.success === true || data.success === "true";

    if (response.ok && success) return { status: "sent" };
    if (/activat/i.test(serverText)) return { status: "activation" };
    return { status: "refused", message: serverText || `error ${response.status}` };
  } catch (error) {
    return { status: "network" };        // no internet, blocked, or too slow
  } finally {
    clearTimeout(timer);
  }
}

async function sendMessage(event) {
  event.preventDefault();
  showStatus("", "");
  mailtoBtn.hidden = true;
  if (!validate()) return;

  // robots fill hidden fields; people don't
  if (form.elements._honey.value) return;

  const details = {
    name: fields.name.value.trim(),
    email: fields.email.value.trim(),
    subject: fields.subject.value.trim(),
    message: fields.message.value.trim(),
  };

  sendBtn.disabled = true;
  sendBtn.textContent = "Sending…";
  const result = await postMessage(details);
  sendBtn.disabled = false;
  sendBtn.textContent = "Send message";

  if (result.status === "sent") {
    form.reset();
    showStatus("success", "Thank you! Your message has been sent.");
    return;
  }

  showMailtoFallback(details);           // always give a way out

  if (result.status === "activation") {
    showStatus(
      "info",
      `Almost there! The mail service has just sent an activation email to ${CONTACT_EMAIL}. ` +
      "Open it (check the spam folder), click the activation link, then press Send again. You only do this once."
    );
  } else if (result.status === "refused") {
    showStatus("failure", `The mail service did not accept the message: “${result.message}”.`);
  } else {
    const hint = window.location.protocol === "file:"
      ? " Tip: you opened this page straight from your computer – try again from the deployed link or with Live Server."
      : "";
    showStatus("failure", `Couldn’t reach the mail service. Check your internet connection and try again.${hint}`);
  }
}

form.addEventListener("submit", sendMessage);
// clear an error as soon as the visitor starts fixing it
Object.values(fields).forEach((field) => field.addEventListener("input", () => setFieldError(field, "")));
