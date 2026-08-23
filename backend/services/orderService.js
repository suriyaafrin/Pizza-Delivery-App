const mongoose = require("mongoose");
const Order = require("../models/Order");
const Inventory = require("../models/Inventory");
const { emitNewOrder, emitInventoryUpdate } = require("../socket");
const { checkAndAlertItem } = require("../jobs/stockAlertJob");

const DELIVERY_FEE = 60;

const getItem = async (id, category) => {
  const item = await Inventory.findById(id);
  if (!item || item.category !== category || !item.isActive) return null;
  return item;
};

// Same logic as your original POST /orders handler, just extracted into a
// reusable function so the SSLCommerz success callback can call it too.
async function createOrderFromCart({ userId, items, deliveryAddress, contactPhone, payment }) {
  const session = await mongoose.startSession();
  try {
    session.startTransaction();

    let subtotal = 0;
    const preparedItems = [];

    for (const line of items) {
      const { baseId, sauceId, cheeseId, vegetableIds = [], quantity = 1 } = line;

      const base = await getItem(baseId, "base");
      const sauce = await getItem(sauceId, "sauce");
      const cheese = await getItem(cheeseId, "cheese");
      if (!base || !sauce || !cheese) {
        throw new Error("Invalid or unavailable base/sauce/cheese selected");
      }

      const vegetables = [];
      for (const vId of vegetableIds) {
        const veg = await getItem(vId, "vegetable");
        if (!veg) throw new Error("Invalid or unavailable vegetable selected");
        vegetables.push(veg);
      }

      if (base.stock < quantity || sauce.stock < quantity || cheese.stock < quantity) {
        throw new Error(`Insufficient stock for ${base.name}/${sauce.name}/${cheese.name}`);
      }
      for (const veg of vegetables) {
        if (veg.stock < quantity) throw new Error(`Insufficient stock for ${veg.name}`);
      }

      const unitPrice =
        300 + base.priceDelta + sauce.priceDelta + cheese.priceDelta +
        vegetables.reduce((sum, v) => sum + v.priceDelta, 0);
      const lineTotal = unitPrice * quantity;
      subtotal += lineTotal;

      preparedItems.push({
        base: base._id,
        sauce: sauce._id,
        cheese: cheese._id,
        vegetables: vegetables.map((v) => v._id),
        quantity,
        lineTotal,
        snapshot: {
          base: base.name,
          sauce: sauce.name,
          cheese: cheese.name,
          vegetables: vegetables.map((v) => v.name),
        },
        _stockRefs: { base, sauce, cheese, vegetables },
      });
    }

    const touchedItems = [];
    for (const line of preparedItems) {
      const { base, sauce, cheese, vegetables } = line._stockRefs;
      base.stock -= line.quantity;
      sauce.stock -= line.quantity;
      cheese.stock -= line.quantity;
      for (const veg of vegetables) veg.stock -= line.quantity;

      await base.save({ session });
      await sauce.save({ session });
      await cheese.save({ session });
      for (const veg of vegetables) await veg.save({ session });

      touchedItems.push(base, sauce, cheese, ...vegetables);
      delete line._stockRefs;
    }

    const total = subtotal + DELIVERY_FEE;

    const order = new Order({
      user: userId,
      items: preparedItems,
      subtotal,
      deliveryFee: DELIVERY_FEE,
      total,
      deliveryAddress,
      contactPhone,
      payment,
    });

    await order.save({ session });
    await session.commitTransaction();

    emitNewOrder(order);
    for (const item of touchedItems) {
      emitInventoryUpdate(item);
      checkAndAlertItem(item);
    }

    return order;
  } catch (err) {
    await session.abortTransaction();
    throw err;
  } finally {
    session.endSession();
  }
}

module.exports = { createOrderFromCart };