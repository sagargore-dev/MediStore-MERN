const mongoose = require("mongoose");
const Product = require("../models/Product");

// Canonical prices (INR) for the built-in 50-item MediStore catalog
const BUILTIN_CATALOG = {
  "1":   { name: "Paracetamol",          price: 25 },
  "2":   { name: "Vitamin C Tablet",     price: 50 },
  "3":   { name: "Cough Syrup",          price: 83 },
  "4":   { name: "Amoxicillin Capsules", price: 65 },
  "5":   { name: "Aspirin",              price: 30 },
  "6":   { name: "Ibuprofen",            price: 45 },
  "7":   { name: "Antacid Syrup",        price: 55 },
  "8":   { name: "Multivitamin",         price: 199 },
  "9p":  { name: "Cetirizine Tablet",    price: 38 },
  "10p": { name: "Omeprazole Capsule",   price: 72 },
  "21":  { name: "Hair Growth Serum",    price: 649 },
  "22":  { name: "Medicated Shampoo",    price: 155 },
  "23":  { name: "Aloe Vera Gel",        price: 120 },
  "24":  { name: "Sunscreen SPF50",      price: 299 },
  "25":  { name: "Moisturizing Cream",   price: 185 },
  "26":  { name: "Anti-Dandruff Shampoo", price: 210 },
  "27":  { name: "Face Wash",            price: 145 },
  "28":  { name: "Vitamin E Capsules",   price: 180 },
  "29":  { name: "Hair Oil",             price: 95 },
  "30":  { name: "Lip Balm SPF15",       price: 65 },
  "31":  { name: "Metformin Tablets",    price: 40 },
  "32":  { name: "Insulin Injection",    price: 592 },
  "33":  { name: "Glucometer Strips",    price: 477 },
  "34":  { name: "Glucose Powder",       price: 65 },
  "35":  { name: "Glipizide Tablet",     price: 55 },
  "36":  { name: "Diabetic Socks",       price: 349 },
  "37":  { name: "Sugar-Free Syrup",     price: 130 },
  "38":  { name: "Omega-3 Capsules",     price: 420 },
  "39":  { name: "Diabetic Foot Cream",  price: 215 },
  "40":  { name: "BP Monitor",           price: 1299 },
  "41":  { name: "Bandages",             price: 279 },
  "42":  { name: "Antiseptic Liquid",    price: 158 },
  "43":  { name: "Cotton Roll",          price: 26 },
  "44":  { name: "Burnol Cream",         price: 75 },
  "45":  { name: "Sterile Gauze Pads",   price: 45 },
  "46":  { name: "Hydrogen Peroxide",    price: 35 },
  "47":  { name: "Elastic Adhesive",     price: 89 },
  "48":  { name: "Dettol Soap",          price: 55 },
  "49":  { name: "Ice Pack",             price: 199 },
  "50":  { name: "First Aid Kit",        price: 549 },
};

/**
 * Validate cart items against authoritative built-in and MongoDB prices.
 */
async function resolveVerifiedOrderItems(items) {
  if (!Array.isArray(items) || items.length === 0) {
    const err = new Error("Order items are required");
    err.statusCode = 400;
    throw err;
  }

  if (items.length > 50) {
    const err = new Error("Too many items in a single order (maximum 50)");
    err.statusCode = 400;
    throw err;
  }

  // Merge duplicate productIds and enforce per-product quantity bounds
  const merged = new Map();
  for (const item of items) {
    const productId = String(item?.productId || "").trim();
    const quantity = Math.floor(Number(item?.quantity));
    if (!productId || !Number.isFinite(quantity) || quantity < 1) {
      const err = new Error("Each item must have a valid productId and positive quantity");
      err.statusCode = 400;
      throw err;
    }
    const existing = merged.get(productId);
    const totalQty = (existing ? existing.quantity : 0) + quantity;
    if (totalQty > 100) {
      const err = new Error("Quantity per product cannot exceed 100");
      err.statusCode = 400;
      throw err;
    }
    merged.set(productId, {
      productId,
      name: item?.name,
      image: item?.image,
      quantity: totalQty,
    });
  }

  const normalizedItems = Array.from(merged.values());
  const customIds = normalizedItems
    .map((item) => item.productId)
    .filter((id) => !Object.hasOwn(BUILTIN_CATALOG, id) && mongoose.Types.ObjectId.isValid(id));

  const dbProducts = customIds.length
    ? await Product.find({ _id: { $in: customIds } })
    : [];
  const dbMap = new Map(dbProducts.map((p) => [String(p._id), p]));

  let totalAmount = 0;
  const verifiedItems = normalizedItems.map((item) => {
    const { productId, quantity } = item;

    if (Object.hasOwn(BUILTIN_CATALOG, productId)) {
      const builtin = BUILTIN_CATALOG[productId];
      totalAmount += builtin.price * quantity;
      return {
        productId,
        name: builtin.name,
        image: item.image || "",
        price: builtin.price,
        quantity,
      };
    }

    const dbProd = dbMap.get(productId);
    if (!dbProd) {
      const err = new Error(`Product "${item.name || productId}" is no longer available`);
      err.statusCode = 400;
      throw err;
    }

    if (dbProd.inStock === false) {
      const err = new Error(`"${dbProd.name}" is currently out of stock`);
      err.statusCode = 400;
      throw err;
    }

    const unitPrice = Number(dbProd.price);
    totalAmount += unitPrice * quantity;
    return {
      productId: String(dbProd._id),
      name: dbProd.name,
      image: dbProd.image || item.image || "",
      price: unitPrice,
      quantity,
    };
  });

  return {
    items: verifiedItems,
    totalAmount: Math.round(totalAmount * 100) / 100,
  };
}

module.exports = {
  BUILTIN_CATALOG,
  resolveVerifiedOrderItems,
};
