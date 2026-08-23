const nodemailer = require("nodemailer");

// If SMTP credentials are not configured, fall back to a "console transport"
// that just logs the email content. This lets the whole email-verification /
// password-reset / low-stock-alert flow be tested end-to-end without a real
// mail provider.
let transporter;

if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
} else {
  transporter = {
    sendMail: async (options) => {
      console.log("\n================ [DEV MAIL - no SMTP configured] ================");
      console.log("To:", options.to);
      console.log("Subject:", options.subject);
      console.log("Body:\n", options.text || options.html);
      console.log("===================================================================\n");
      return { messageId: "dev-console-" + Date.now() };
    },
  };
}

const sendEmail = async ({ to, subject, text, html }) => {
  const from = process.env.SMTP_FROM || "Pizza Hub <no-reply@pizzahub.com>";
  return transporter.sendMail({ from, to, subject, text, html });
};

module.exports = { sendEmail };
