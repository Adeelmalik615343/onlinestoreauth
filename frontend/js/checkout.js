document.addEventListener("DOMContentLoaded", async () => {
  const checkoutForm = document.getElementById("checkoutForm");
  const checkoutMessage = document.getElementById("checkoutMessage");
  const paymentRadios = document.querySelectorAll('input[name="paymentMethod"]');
  const easyPaisaInfo = document.getElementById("easyPaisaInfo");
  const cardForm = document.getElementById("cardForm");
  const cardErrors = document.getElementById("cardErrors");
  const cardElementContainer = document.getElementById("cardElement");

  let stripe = null;
  let cardElement = null;

  async function initializeStripe() {
    try {
      const res = await fetch("/api/stripe-key");
      const data = await res.json();

      if (!res.ok || !data.publishableKey) {
        console.warn("Stripe publishable key not available", data);
        return;
      }

      stripe = Stripe(data.publishableKey);
      const elements = stripe.elements();
      cardElement = elements.create("card", {
        style: {
          base: {
            color: "#212529",
            fontSize: "16px",
            fontFamily: "Arial, sans-serif",
            "::placeholder": {
              color: "#6c757d"
            }
          },
          invalid: {
            color: "#dc3545"
          }
        }
      });
      cardElement.mount(cardElementContainer);
      cardElement.on("change", event => {
        cardErrors.textContent = event.error ? event.error.message : "";
      });
    } catch (error) {
      console.error("Stripe initialization failed:", error);
    }
  }

  await initializeStripe();

  // Toggle payment method forms
  paymentRadios.forEach(radio => {
    radio.addEventListener("change", () => {
      const method = document.querySelector('input[name="paymentMethod"]:checked').value;
      easyPaisaInfo.style.display = method === "EasyPaisa" ? "block" : "none";
      cardForm.style.display = method === "Card" ? "block" : "none";
    });
  });

  checkoutForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    checkoutMessage.innerHTML = "";

    const name = document.getElementById("name").value;
    const email = document.getElementById("email").value;
    const address = document.getElementById("address").value;
    const products = JSON.parse(localStorage.getItem("cart")) || [];
    const paymentMethod = document.querySelector('input[name="paymentMethod"]:checked')?.value;
    const latitude = document.getElementById("latitude").value;
    const longitude = document.getElementById("longitude").value;

    if (!paymentMethod) {
      checkoutMessage.innerHTML = `<p class="text-danger">Please select payment method</p>`;
      return;
    }

    if (!products.length) {
      checkoutMessage.innerHTML = `<p class="text-danger">Your cart is empty!</p>`;
      return;
    }

    let paymentIntentId = null;
    const total = products.reduce((sum, p) => sum + (p.price * (p.quantity || 1)), 0);

    if (paymentMethod === "Card") {
      if (!stripe || !cardElement) {
        checkoutMessage.innerHTML = `<p class="text-danger">Card payments are not available right now.</p>`;
        return;
      }

      try {
        const createIntentResponse = await fetch("/api/orders/create-payment-intent", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ amount: Math.round(total * 100), currency: "usd", metadata: { name, email } })
        });

        const intentData = await createIntentResponse.json();

        if (!intentData.success || !intentData.clientSecret) {
          checkoutMessage.innerHTML = `<p class="text-danger">Unable to start card payment.</p>`;
          return;
        }

        const paymentResult = await stripe.confirmCardPayment(intentData.clientSecret, {
          payment_method: {
            card: cardElement,
            billing_details: { name, email }
          }
        });

        if (paymentResult.error) {
          checkoutMessage.innerHTML = `<p class="text-danger">${paymentResult.error.message}</p>`;
          return;
        }

        if (!paymentResult.paymentIntent || paymentResult.paymentIntent.status !== "succeeded") {
          checkoutMessage.innerHTML = `<p class="text-danger">Payment not completed. Please try again.</p>`;
          return;
        }

        paymentIntentId = paymentResult.paymentIntent.id;
      } catch (err) {
        console.error(err);
        checkoutMessage.innerHTML = `<p class="text-danger">Card payment failed. Please try again.</p>`;
        return;
      }
    }

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, address, products, paymentMethod, paymentIntentId, latitude, longitude })
      });

      const data = await res.json();

      if (data.success) {
        checkoutMessage.innerHTML = `
          <div class="alert alert-success text-center">
            <h5>${data.message}</h5>
            <p class="mb-1">Your Tracking ID:</p>
            <h4 id="trackId">${data.trackingId}</h4>
            <button class="btn btn-outline-primary btn-sm mt-2" onclick="copyTracking()">Copy Tracking ID</button>
            <br>
            <a href="/track" class="btn btn-dark mt-3">Track Your Order</a>
          </div>
        `;

        localStorage.removeItem("cart");
        checkoutForm.reset();
      } else {
        checkoutMessage.innerHTML = `<p class="text-danger">${data.message}</p>`;
      }
    } catch (err) {
      console.error(err);
      checkoutMessage.innerHTML = `<p class="text-danger">Server error.</p>`;
    }
  });
});

// Copy tracking ID
function copyTracking() {
  const text = document.getElementById("trackId").innerText;
  navigator.clipboard.writeText(text);
  alert("Tracking ID copied!");
}
