const test = require("node:test");
const assert = require("node:assert/strict");

const { resolveVerifiedOrderItems } = require("../utils/priceCatalog");
const { createRateLimiter, securityHeaders } = require("../middleware/security");

test("resolveVerifiedOrderItems ignores tampered client prices for built-in products", async () => {
  const result = await resolveVerifiedOrderItems([
    { productId: "1", name: "Fake Name", price: 1, quantity: 2 },
    { productId: "2", price: 0, quantity: 3 },
  ]);

  assert.equal(result.items[0].price, 25);
  assert.equal(result.items[0].name, "Paracetamol");
  assert.equal(result.items[1].price, 50);
  assert.equal(result.totalAmount, 25 * 2 + 50 * 3);
});

test("resolveVerifiedOrderItems rejects unknown product IDs and invalid quantities", async () => {
  await assert.rejects(
    () => resolveVerifiedOrderItems([{ productId: "does-not-exist", price: 10, quantity: 1 }]),
    /no longer available/
  );
  await assert.rejects(
    () => resolveVerifiedOrderItems([{ productId: "1", price: 25, quantity: 0 }]),
    /valid productId and positive quantity/
  );
});

test("securityHeaders sets defensive response headers", () => {
  const headers = {};
  const res = {
    setHeader: (k, v) => {
      headers[k] = v;
    },
  };
  let called = false;
  securityHeaders({}, res, () => {
    called = true;
  });

  assert.equal(called, true);
  assert.equal(headers["X-Content-Type-Options"], "nosniff");
  assert.equal(headers["X-Frame-Options"], "DENY");
});

test("createRateLimiter blocks requests exceeding max within window", () => {
  const limiter = createRateLimiter({ windowMs: 10000, max: 2, message: "Limited" });
  const req = { ip: "127.0.0.1" };
  let lastStatus = 200;
  let lastBody = null;
  let nextCount = 0;

  const res = {
    setHeader: () => {},
    status: (code) => {
      lastStatus = code;
      return {
        json: (body) => {
          lastBody = body;
        },
      };
    },
  };

  limiter(req, res, () => {
    nextCount += 1;
  });
  limiter(req, res, () => {
    nextCount += 1;
  });
  limiter(req, res, () => {
    nextCount += 1;
  });

  assert.equal(nextCount, 2);
  assert.equal(lastStatus, 429);
  assert.deepEqual(lastBody, { message: "Limited" });
});

test("resolveVerifiedOrderItems rejects prototype property names and duplicate-line quantity bypass", async () => {
  await assert.rejects(
    () => resolveVerifiedOrderItems([{ productId: "toString", price: 10, quantity: 1 }]),
    /no longer available/
  );
  await assert.rejects(
    () => resolveVerifiedOrderItems([{ productId: "constructor", price: 10, quantity: 1 }]),
    /no longer available/
  );
  await assert.rejects(
    () =>
      resolveVerifiedOrderItems([
        { productId: "1", price: 25, quantity: 60 },
        { productId: "1", price: 25, quantity: 50 },
      ]),
    /cannot exceed 100/
  );
  const tooMany = Array.from({ length: 51 }, () => ({ productId: "1", price: 25, quantity: 1 }));
  await assert.rejects(() => resolveVerifiedOrderItems(tooMany), /maximum 50/);
});

test("auth helpers sanitize e-commerce profile fields and strip secrets on serializeUser", () => {
  const authRouter = require("../routes/auth");
  const { extractProfileUpdates, serializeUser } = authRouter._helpers;

  const valid = extractProfileUpdates({
    phone: "9876543210",
    alternatePhone: "9823012345",
    address: "Flat 204, MG Road",
    landmark: "Near City Hospital",
    city: "Pune",
    state: "Maharashtra",
    pincode: "411001",
    addressType: "WORK",
    gender: "MALE",
    dateOfBirth: "1998-05-12",
  });
  assert.equal(valid.error, undefined);
  assert.equal(valid.updates.addressType, "work");
  assert.equal(valid.updates.gender, "male");
  assert.equal(valid.updates.pincode, "411001");

  const badPhone = extractProfileUpdates({ phone: "12345" });
  assert.match(badPhone.error, /10 to 15 digits/);

  const badPin = extractProfileUpdates({ pincode: "123" });
  assert.match(badPin.error, /PIN/i);

  const serialized = serializeUser({
    _id: "u1",
    name: "Rahul",
    email: "rahul@example.com",
    role: "user",
    password: "$2a$10$hashedpassword",
    resetPasswordTokenHash: "secret-hash",
    googleId: "gid-123",
    authProvider: "local",
    phone: "9876543210",
    state: "Maharashtra",
  });
  assert.equal(serialized.hasPassword, true);
  assert.equal(serialized.password, undefined);
  assert.equal(serialized.resetPasswordTokenHash, undefined);
  assert.equal(serialized.googleId, undefined);
});

test("mailer escapes HTML in reset password OTP emails and auth OTP hashes verify safely", () => {
  const { buildResetEmailContent, escapeHtml } = require("../utils/mailer");
  const { hashResetOtp, verifyResetOtpHash } = require("../routes/auth")._helpers;
  assert.equal(escapeHtml('<script>"alert"</script>'), "&lt;script&gt;&quot;alert&quot;&lt;/script&gt;");

  const email = buildResetEmailContent({
    name: '<b>Rahul</b>',
    otp: "482910",
    expiresMinutes: 10,
  });
  assert.ok(email.html.includes("&lt;b&gt;Rahul&lt;/b&gt;"));
  assert.ok(!email.html.includes("<b>Rahul</b>"));
  assert.ok(email.html.includes("482910"));
  assert.ok(email.subject.includes("482910"));

  const hash = hashResetOtp("Rahul@Example.com", "482910");
  assert.equal(verifyResetOtpHash("rahul@example.com", "482910", hash), true);
  assert.equal(verifyResetOtpHash("rahul@example.com", "000000", hash), false);
  assert.equal(verifyResetOtpHash("other@example.com", "482910", hash), false);
});
