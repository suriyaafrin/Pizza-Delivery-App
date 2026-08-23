// Seeds initial inventory (5 bases, 5 sauces, cheeses, vegetables) and the
// first admin account (from ADMIN_EMAIL / ADMIN_PASSWORD in .env).
// Run with: npm run seed
require("dotenv").config();
const connectDB = require("./config/db");
const Inventory = require("./models/Inventory");
const Admin = require("./models/Admin");

const bases = [
  { name: "Classic Hand Tossed", stock: 100, priceDelta: 0 },
  { name: "Thin & Crispy", stock: 100, priceDelta: 0 },
  { name: "Cheese Burst", stock: 60, priceDelta: 80 },
  { name: "Whole Wheat", stock: 50, priceDelta: 20 },
  { name: "Gluten Free", stock: 30, priceDelta: 60 },
];

const sauces = [
  { name: "Classic Tomato", stock: 100, priceDelta: 0 },
  { name: "BBQ", stock: 80, priceDelta: 20 },
  { name: "Peri Peri", stock: 70, priceDelta: 20 },
  { name: "Alfredo (White Sauce)", stock: 60, priceDelta: 30 },
  { name: "Pesto", stock: 40, priceDelta: 30 },
];

const cheeses = [
  { name: "Mozzarella", stock: 100, priceDelta: 0 },
  { name: "Cheddar", stock: 70, priceDelta: 20 },
  { name: "Parmesan", stock: 50, priceDelta: 30 },
  { name: "Extra Cheese Blend", stock: 60, priceDelta: 50 },
];

const vegetables = [
  { name: "Onion", stock: 120, priceDelta: 10 },
  { name: "Capsicum", stock: 120, priceDelta: 10 },
  { name: "Mushroom", stock: 90, priceDelta: 15 },
  { name: "Sweet Corn", stock: 100, priceDelta: 10 },
  { name: "Black Olives", stock: 70, priceDelta: 15 },
  { name: "Jalapeno", stock: 80, priceDelta: 10 },
  { name: "Tomato", stock: 100, priceDelta: 10 },
  { name: "Baby Spinach", stock: 60, priceDelta: 15 },
];

const seed = async () => {
  await connectDB();

  const threshold = Number(process.env.LOW_STOCK_THRESHOLD) || 20;

  const upsertMany = async (list, category) => {
    for (const it of list) {
      await Inventory.findOneAndUpdate(
        { name: it.name, category },
        { ...it, category, lowStockThreshold: threshold },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
    }
  };

  await upsertMany(bases, "base");
  await upsertMany(sauces, "sauce");
  await upsertMany(cheeses, "cheese");
  await upsertMany(vegetables, "vegetable");
  console.log("[Seed] Inventory seeded (bases, sauces, cheeses, vegetables)");

  const adminEmail = (process.env.ADMIN_EMAIL || "admin@pizzahub.com").toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || "Admin@12345";

  const existingAdmin = await Admin.findOne({ email: adminEmail });
  if (!existingAdmin) {
    await Admin.create({ name: "Pizza Hub Admin", email: adminEmail, password: adminPassword });
    console.log(`[Seed] Admin account created: ${adminEmail} / ${adminPassword}`);
  } else {
    console.log(`[Seed] Admin account already exists: ${adminEmail}`);
  }

  console.log("[Seed] Done.");
  process.exit(0);
};

seed().catch((err) => {
  console.error("[Seed] Failed:", err);
  process.exit(1);
});
