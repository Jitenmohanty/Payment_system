// src/components/TopupPage.jsx
import React, { useState } from "react";
import axios from "axios";
import {
  loadStripe
} from "@stripe/stripe-js";
import {
  Elements,
  CardElement,
  useStripe,
  useElements
} from "@stripe/react-stripe-js";

// Only publishable key goes to client!
const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY);

function PaymentForm({ organisationId }) {
  const stripe = useStripe();
  const elements = useElements();

  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMsg("");
    setLoading(true);

    try {
      // Step 1 → Ask backend to create PaymentIntent
      const res = await axios.post(
        "http://localhost:4000/payments/topup-prepaid",
        {
          organisationId,
          amount
        },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );

      const clientSecret = res.data.client_secret;

      // Step 2 → Confirm payment on Stripe
      const result = await stripe.confirmCardPayment(clientSecret, {
        payment_method: {
          card: elements.getElement(CardElement),
        },
      });

      if (result.error) {
        setMsg("Payment failed: " + result.error.message);
      } else if (result.paymentIntent.status === "succeeded") {
        setMsg("Payment successful! Balance will update shortly.");
      }
    } catch (err) {
      setMsg("Error: " + err.message);
    }

    setLoading(false);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="max-w-lg mx-auto bg-white shadow p-6 rounded-lg space-y-4"
    >
      <h2 className="text-xl font-semibold">Top-up Prepaid Balance</h2>

      <input
        type="number"
        step="0.01"
        placeholder="Enter amount (USD)"
        className="w-full p-3 border rounded"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
      />

      <div className="p-3 border rounded bg-gray-50">
        <CardElement />
      </div>

      <button
        disabled={!stripe || loading}
        className="w-full bg-blue-600 text-white py-3 rounded hover:bg-blue-700"
      >
        {loading ? "Processing..." : "Pay Now"}
      </button>

      {msg && <p className="text-center text-sm mt-3">{msg}</p>}
    </form>
  );
}

export default function TopupPage() {
  const organisationId = 6; // TODO: Replace with logged-in user's organisation

  return (
    <div className="min-h-screen bg-gray-100 p-10">
      <Elements stripe={stripePromise}>
        <PaymentForm organisationId={organisationId} />
      </Elements>
    </div>
  );
}
