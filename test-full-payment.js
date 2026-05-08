require("dotenv").config();
const Stripe = require("stripe");
const fetch = require("node-fetch");
const stripe = Stripe(process.env.STRIPE_SECRET_KEY);

(async () => {
  try {
    // Create payment intent
    const pi = await stripe.paymentIntents.create({ amount: 1000, currency: "usd", payment_method_types: ["card"] });
    console.log("Created PI:", pi.id, pi.status);

    // Confirm with test token
    const confirmed = await stripe.paymentIntents.confirm(pi.id, { payment_method_data: { type: "card", card: { token: "tok_visa" } } });
    console.log("Confirmed PI:", confirmed.id, confirmed.status, confirmed.amount_received);

    // Now test order creation
    const orderRes = await fetch("http://127.0.0.1:5000/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Test User",
        email: "test@example.com",
        address: "123 Test St",
        products: [{ name: "Test Product", price: 10, image: "test.jpg", quantity: 1 }],
        paymentMethod: "Card",
        paymentIntentId: confirmed.id
      })
    });
    const orderData = await orderRes.json();
    console.log("Order result:", orderData);
  } catch (err) {
    console.error("Error:", err.message);
  }
})();
