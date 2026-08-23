const cron = require("node-cron");
const Inventory = require("../models/Inventory");
const Admin = require("../models/Admin");
const { sendEmail } = require("../config/mailer");

const ALERT_COOLDOWN_MS = 6 * 60 * 60 * 1000; // don't re-alert on the same item within 6h

// Checks a single inventory item and emails all admins if it's below its
// configured threshold and hasn't already been alerted recently.
const checkAndAlertItem = async (item) => {
  try {
    if (item.stock >= item.lowStockThreshold) return false;

    if (item.lastAlertSentAt && Date.now() - item.lastAlertSentAt.getTime() < ALERT_COOLDOWN_MS) {
      return false; // already alerted recently, avoid spamming
    }

    const admins = await Admin.find().select("email name");
    if (admins.length === 0) return false;

    const subject = `⚠ Low stock alert: ${item.name} (${item.category})`;
    const html = `
      <p>Hi,</p>
      <p><strong>${item.name}</strong> (${item.category}) has fallen below the configured threshold.</p>
      <ul>
        <li>Current stock: <strong>${item.stock} ${item.unit || "units"}</strong></li>
        <li>Threshold: ${item.lowStockThreshold} ${item.unit || "units"}</li>
      </ul>
      <p>Please restock soon via the admin inventory dashboard.</p>
    `;

    await Promise.all(
      admins.map((admin) =>
        sendEmail({ to: admin.email, subject, html, text: `${item.name} stock is at ${item.stock}, below threshold ${item.lowStockThreshold}` })
      )
    );

    item.lastAlertSentAt = new Date();
    await item.save();
    console.log(`[StockAlert] Sent low-stock alert for "${item.name}" to ${admins.length} admin(s)`);
    return true;
  } catch (err) {
    console.error("[StockAlert] Error checking/alerting item:", err.message);
    return false;
  }
};

// Scans the whole inventory collection for anything under threshold.
const runStockCheck = async () => {
  try {
    const items = await Inventory.find({ isActive: true });
    for (const item of items) {
      await checkAndAlertItem(item);
    }
  } catch (err) {
    console.error("[StockAlert] Scheduled check failed:", err.message);
  }
};

// Registers the recurring cron job. Schedule is configurable via
// STOCK_CHECK_CRON (default: every 30 minutes).
const scheduleStockAlertJob = () => {
  const schedule = process.env.STOCK_CHECK_CRON || "*/30 * * * *";
  if (!cron.validate(schedule)) {
    console.error(`[StockAlert] Invalid STOCK_CHECK_CRON expression "${schedule}", falling back to */30 * * * *`);
  }
  const finalSchedule = cron.validate(schedule) ? schedule : "*/30 * * * *";

  cron.schedule(finalSchedule, () => {
    console.log(`[StockAlert] Running scheduled inventory check (${new Date().toISOString()})`);
    runStockCheck();
  });

  console.log(`[StockAlert] Cron job scheduled: "${finalSchedule}"`);
};

module.exports = { scheduleStockAlertJob, runStockCheck, checkAndAlertItem };
