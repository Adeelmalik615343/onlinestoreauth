const Order = require("../models/Order");
const transporter = require("../config/email");
const stripe = require("stripe")(process.env.STRIPE_SECRET_KEY);
const emailEnabled = process.env.EMAIL_ENABLED === "true";

// Generate Tracking ID
function generateTrackingId() {
  return "ORD" + Date.now();
}

// Get all orders
const getOrders = async (req, res) => {
  try {
    const orders = await Order.find();
    res.json(orders);
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// Create Stripe PaymentIntent for card checkout
const createPaymentIntent = async (req, res) => {
  try {
    const { amount, currency = 'usd', metadata } = req.body;

    if (!process.env.STRIPE_SECRET_KEY) {
      return res.status(400).json({ success: false, message: "Stripe is not configured" });
    }

    if (!amount || amount <= 0) {
      return res.status(400).json({ success: false, message: "Invalid payment amount" });
    }

    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount),
      currency,
      payment_method_types: ['card'],
      metadata: metadata || {}
    });

    res.json({ success: true, clientSecret: paymentIntent.client_secret });
  } catch (error) {
    console.error('Create PaymentIntent failed:', error);
    res.status(500).json({ success: false, message: 'Failed to create payment intent' });
  }
};

// Add new order
const addOrder = async (req, res) => {
  try {
    const { name, email, address, products, paymentMethod, paymentIntentId, latitude, longitude } = req.body;

    if (!name || !email || !address || !products.length || !paymentMethod) {
      return res.status(400).json({ success: false, message: "All fields are required" });
    }

    const formattedProducts = products.map(p => ({
      name: p.name,
      price: p.price,
      image: p.image,
      quantity: p.quantity || 1
    }));

    const total = formattedProducts.reduce((sum, p) => sum + (p.price * p.quantity), 0);

    let paymentDetails = null;

    if (paymentMethod === "Card") {
      if (!process.env.STRIPE_SECRET_KEY) {
        return res.status(400).json({ success: false, message: "Card payment not configured" });
      }

      if (!paymentIntentId) {
        return res.status(400).json({ success: false, message: "Payment intent ID is required for card payments" });
      }

      try {
        const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

        if (!paymentIntent || !['succeeded', 'requires_capture'].includes(paymentIntent.status)) {
          return res.status(400).json({ success: false, message: "Payment has not been completed successfully" });
        }

        const expectedAmount = Math.round(total * 100);
        const receivedAmount = paymentIntent.amount_received || paymentIntent.amount;

        if (receivedAmount !== expectedAmount) {
          return res.status(400).json({ success: false, message: "Payment amount does not match order total" });
        }

        const charge = paymentIntent.charges?.data?.[0];
        const card = charge?.payment_method_details?.card;

        paymentDetails = {
          last4: card?.last4 || 'XXXX',
          brand: card?.brand || 'unknown',
          paymentIntentId: paymentIntent.id
        };
      } catch (error) {
        console.error('Validate payment failed:', error);
        return res.status(400).json({ success: false, message: `Payment validation failed: ${error.message || 'unknown error'}` });
      }
    }

    const newOrder = new Order({
      name,
      email,
      address,
      products: formattedProducts,
      paymentMethod,
      cardDetails: paymentDetails,
      trackingId: generateTrackingId(),
      status: "Pending"
    });

    // Set location if provided
    if (latitude && longitude) {
      newOrder.location = {
        lat: parseFloat(latitude),
        lng: parseFloat(longitude)
      };
    }

    await newOrder.save();

    // Send email notification
    try {
      const mailOptions = {
        from: process.env.EMAIL_USER,
        to: email,
        subject: "Order Confirmation - " + newOrder.trackingId,
        html: `
          <h2>Thank you for your order!</h2>
          <p>Hi ${name},</p>
          <p>Your order has been placed successfully.</p>
          <p><strong>Tracking ID:</strong> ${newOrder.trackingId}</p>
          <p><strong>Status:</strong> ${newOrder.status}</p>
          <h3>Order Details:</h3>
          <ul>
            ${formattedProducts.map(p => `<li>${p.name} - $${p.price} x ${p.quantity}</li>`).join('')}
          </ul>
          <p><strong>Total:</strong> $${formattedProducts.reduce((sum, p) => sum + (p.price * p.quantity), 0)}</p>
          <p>We will notify you when your order is shipped.</p>
          <br>
          <p>Best regards,<br>My Store Team</p>
        `
      };

      console.log("=== EMAIL NOTIFICATION ===");
      console.log("To:", email);
      console.log("Subject:", mailOptions.subject);
      if (emailEnabled && process.env.EMAIL_USER && process.env.EMAIL_PASS) {
        await transporter.sendMail(mailOptions);
        console.log("Email sent successfully.");
      } else {
        console.log("Email not sent: EMAIL_ENABLED is false or credentials are missing.");
      }
      console.log("=== END EMAIL NOTIFICATION ===");
    } catch (emailErr) {
      console.error("Email sending failed:", emailErr);
      // Don't fail the order if email fails
    }

    res.json({
      success: true,
      message: "Order placed successfully",
      trackingId: newOrder.trackingId
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// Track Order
const trackOrder = async (req, res) => {
  try {
    const { trackingId } = req.params;

    const order = await Order.findOne({ trackingId });

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    res.json({
      success: true,
      ...order._doc
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// Update Order Status
const updateOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const updatedOrder = await Order.findByIdAndUpdate(id, { status }, { new: true });
    if (!updatedOrder) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    res.json({ success: true, message: "Order status updated", order: updatedOrder });

  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// Delete Order
const deleteOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const deletedOrder = await Order.findByIdAndDelete(id);
    if (!deletedOrder) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    res.json({ success: true, message: "Order deleted" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// 🔥 NEW: Update live location (for rider / testing)
const updateLocation = async (req, res) => {
  try {
    const { trackingId } = req.params;
    const { lat, lng } = req.body;

    const order = await Order.findOne({ trackingId });

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    order.location = { lat, lng };
    await order.save();

    res.json({ success: true, message: "Location updated" });

  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

module.exports = { getOrders, createPaymentIntent, addOrder, trackOrder, updateOrder, deleteOrder, updateLocation };