import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  PaymentElement,
  useStripe,
  useElements,
  ExpressCheckoutElement,
} from "@stripe/react-stripe-js";
import { createSubscription, confirmSubscription } from "../api/subscription";
import { useState } from "react";

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY);

function SubscribeForm() {
  const stripe = useStripe();
  const elements = useElements();
  const user = JSON.parse(localStorage.getItem("user"));
  const token = localStorage.getItem("token");

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const startSubscription = async (e) => {
    e.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    try {
      setLoading(true);
      setMessage("");

      // ✅ 1️⃣ Create SetupIntent
      const { data } = await createSubscription(token, {
        organisationId: user.organisationId,
        priceId: "price_1SYNG1SAl505I7xcqDP9Ks7z",
        customerName: user.name,
        customerEmail: user.email,
      });

      // ✅ 2️⃣ Confirm setup with Payment Element
      const { error: submitError } = await elements.submit();
      if (submitError) {
        setMessage(submitError.message);
        setLoading(false);
        return;
      }

      const { error: setupError, setupIntent } = await stripe.confirmSetup({
        elements,
        clientSecret: data.clientSecret,
        confirmParams: {
          return_url: window.location.origin + "/subscription-success",
        },
        redirect: "if_required",
      });

      if (setupError) {
        setMessage(setupError.message);
        setLoading(false);
        return;
      }

      // ✅ 3️⃣ Create subscription in backend
      const confirmRes = await confirmSubscription(token, {
        organisationId: user.organisationId,
        priceId: data.priceId,
        paymentMethodId: setupIntent.payment_method,
        customerId: data.customerId,
      });

      // ✅ 4️⃣ Confirm first invoice payment (3DS)
      const { error: paymentError } = await stripe.confirmCardPayment(
        confirmRes.data.clientSecret
      );

      if (paymentError) {
        setMessage(paymentError.message);
        setLoading(false);
        return;
      }

      // ✅ 5️⃣ Success
      setMessage("✅ Subscription activated successfully!");
      setLoading(false);
    } catch (err) {
      console.error(err);
      setMessage("⚠️ Subscription failed. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-indigo-50 via-white to-purple-50 py-12 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Subscribe to Daily Auto Recharge
          </h1>
          <p className="text-gray-600 text-lg">
            Choose your preferred payment method below
          </p>
        </div>

        {/* Pricing Card */}
        <div className="bg-white rounded-2xl shadow-xl p-8 mb-6">
          <div className="flex items-center justify-between mb-6 pb-6 border-b border-gray-200">
            <div>
              <h3 className="text-2xl font-bold text-gray-900">Premium Plan</h3>
              <p className="text-gray-600 mt-1">Billed daily</p>
            </div>
            <div className="text-right">
              <p className="text-4xl font-bold text-indigo-600">₹99</p>
              <p className="text-gray-500 text-sm">per day</p>
            </div>
          </div>

          {/* Features */}
          <div className="space-y-3 mb-8">
            <div className="flex items-center text-gray-700">
              <svg className="w-5 h-5 text-green-500 mr-3" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/>
              </svg>
              Automatic daily recharge
            </div>
            <div className="flex items-center text-gray-700">
              <svg className="w-5 h-5 text-green-500 mr-3" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/>
              </svg>
              Cancel anytime
            </div>
            <div className="flex items-center text-gray-700">
              <svg className="w-5 h-5 text-green-500 mr-3" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/>
              </svg>
              Secure payment processing
            </div>
          </div>

          <form onSubmit={startSubscription}>
            {/* Express Checkout (Google Pay, Apple Pay, etc.) */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                Quick Payment Options
              </label>
              <ExpressCheckoutElement
                options={{
                  buttonType: {
                    applePay: "subscribe",
                    googlePay: "subscribe",
                  },
                }}
              />
            </div>

            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-4 bg-white text-gray-500 font-medium">
                  Or pay with card
                </span>
              </div>
            </div>

            {/* Payment Element - Supports Cards, UPI (if available in region), and more */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                Payment Details
              </label>
              <PaymentElement
                options={{
                  layout: {
                    type: "tabs",
                    defaultCollapsed: false,
                  },
                  fields: {
                    billingDetails: {
                      address: {
                        country: "auto",
                      },
                    },
                  },
                }}
              />
            </div>

            {/* Message Display */}
            {message && (
              <div
                className={`mb-6 p-4 rounded-lg ${
                  message.includes("✅")
                    ? "bg-green-50 text-green-800 border border-green-200"
                    : "bg-red-50 text-red-800 border border-red-200"
                }`}
              >
                <p className="text-sm font-medium">{message}</p>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={!stripe || loading}
              className="w-full bg-linear-to-r from-indigo-600 to-purple-600 text-white font-bold py-4 px-6 rounded-xl hover:from-indigo-700 hover:to-purple-700 focus:outline-none focus:ring-4 focus:ring-indigo-300 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
            >
              {loading ? (
                <span className="flex items-center justify-center">
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Processing...
                </span>
              ) : (
                "Subscribe Now"
              )}
            </button>

            {/* Security Badge */}
            <div className="mt-6 flex items-center justify-center text-sm text-gray-500">
              <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd"/>
              </svg>
              Secured by Stripe
            </div>
          </form>
        </div>

        {/* Test Mode Notice */}
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-center">
          <p className="text-sm text-yellow-800 font-medium">
            🧪 Test Mode Active
          </p>
          <p className="text-xs text-yellow-700 mt-1">
            Use test card: 4242 4242 4242 4242 | Any future date | Any CVC
          </p>
        </div>
      </div>
    </div>
  );
}

export default function Subscribe() {
  const [clientSecret, setClientSecret] = useState("");
  const user = JSON.parse(localStorage.getItem("user"));

  // Optional: Pre-create SetupIntent for faster loading
  // You can load this on component mount if you prefer

  const appearance = {
    theme: "stripe",
    variables: {
      colorPrimary: "#4F46E5",
      colorBackground: "#ffffff",
      colorText: "#1F2937",
      colorDanger: "#EF4444",
      fontFamily: "system-ui, sans-serif",
      spacingUnit: "4px",
      borderRadius: "8px",
    },
  };

  const options = {
    mode: "setup",
    currency: "inr",
    setupFutureUsage: "off_session",
    appearance,
  };

  return (
    <Elements stripe={stripePromise} options={options}>
      <SubscribeForm />
    </Elements>
  );
}
