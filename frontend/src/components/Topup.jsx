import { useState, useEffect } from "react";
import axios from "axios";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  PaymentElement,
  ExpressCheckoutElement,
  useStripe,
  useElements,
} from "@stripe/react-stripe-js";

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY);

function TopupForm({ clientSecret }) {
  const stripe = useStripe();
  const elements = useElements();

  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [expressCheckoutReady, setExpressCheckoutReady] = useState(false);

  const payNow = async (e) => {
    e.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setLoading(true);
    setMsg("");

    try {
      // Submit the form to validate
      const { error: submitError } = await elements.submit();
      if (submitError) {
        setMsg(submitError.message);
        setLoading(false);
        return;
      }

      // ✅ FIX: Pass billing details including country since we set it to "never"
      const { error, paymentIntent } = await stripe.confirmPayment({
        elements,
        clientSecret,
        confirmParams: {
          return_url: window.location.origin + "/topup-success",
          payment_method_data: {
            billing_details: {
              name: user.name || "Customer",
              email: user.email,
              address: {
                country: "IN", // ✅ Required since we set country: "never"
              },
            },
          },
        },
        redirect: "if_required",
      });

      if (error) {
        setMsg(error.message);
      } else if (paymentIntent && paymentIntent.status === "succeeded") {
        setMsg("🎉 Payment successful! Your balance will be updated shortly.");
        setTimeout(() => {
          window.location.reload();
        }, 2000);
      }
    } catch (err) {
      setMsg(err.message || "Payment failed. Please try again.");
    }

    setLoading(false);
  };

  // Express Checkout handler
  const onExpressCheckoutConfirm = async (event) => {
    const { error: submitError } = await elements.submit();
    if (submitError) {
      return;
    }

    // ✅ FIX: Also add billing details for express checkout
    const { error } = await stripe.confirmPayment({
      elements,
      clientSecret,
      confirmParams: {
        return_url: window.location.origin + "/topup-success",
        payment_method_data: {
          billing_details: {
            address: {
              country: "IN",
            },
          },
        },
      },
    });

    if (error) {
      setMsg(error.message);
    }
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-blue-50 via-white to-indigo-50 py-12 px-4">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-linear-to-br from-blue-500 to-indigo-600 rounded-full mb-4">
            <svg
              className="w-8 h-8 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Top-Up Your Balance
          </h1>
          <p className="text-gray-600 text-lg">
            Add funds to your account instantly
          </p>
        </div>

        {/* Account Info Card */}
        <div className="bg-linear-to-r from-blue-600 to-indigo-600 rounded-2xl shadow-xl p-6 mb-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm font-medium mb-1">
                Account Holder
              </p>
              <p className="text-2xl font-bold">{user.name || "User"}</p>
              <p className="text-blue-100 text-sm mt-1">{user.email}</p>
            </div>
            <div className="text-right">
              <p className="text-blue-100 text-sm font-medium mb-1">
                Organization ID
              </p>
              <p className="text-lg font-mono bg-white/20 px-3 py-1 rounded">
                #{user.organisationId}
              </p>
            </div>
          </div>
        </div>

        {/* Payment Card */}
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <form onSubmit={payNow}>
            {/* Express Checkout Section */}
            <div className="mb-8">
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                💳 Quick Payment Options
              </label>
              <ExpressCheckoutElement
                onConfirm={onExpressCheckoutConfirm}
                onReady={({ availablePaymentMethods }) => {
                  if (availablePaymentMethods) {
                    setExpressCheckoutReady(true);
                  }
                }}
                options={{
                  buttonType: {
                    applePay: "buy",
                    googlePay: "buy",
                  },
                  buttonHeight: 48,
                }}
              />
            </div>

            {expressCheckoutReady && (
              <div className="relative my-8">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-300"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-4 bg-white text-gray-500 font-medium">
                    Or choose another payment method
                  </span>
                </div>
              </div>
            )}

            {/* Payment Method Section */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                💰 Select Payment Method
              </label>
              <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                <PaymentElement
                  options={{
                    layout: {
                      type: "tabs",
                      defaultCollapsed: false,
                      radios: false,
                      spacedAccordionItems: true,
                    },
                    // ✅ OPTION 1: Remove the fields config to let Stripe collect country
                    // OR
                    // ✅ OPTION 2: Keep it as "never" but pass country in confirmPayment (as we did above)
                    fields: {
                      billingDetails: {
                        address: {
                          country: "never", // We'll pass it manually in confirmPayment
                        },
                      },
                    },
                    wallets: {
                      applePay: "auto",
                      googlePay: "auto",
                    },
                  }}
                />
              </div>
              
              {/* Payment Method Info Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
                <div className="bg-linear-to-br from-purple-50 to-purple-100 p-4 rounded-lg border border-purple-200">
                  <div className="flex items-center mb-2">
                    <svg className="w-5 h-5 text-purple-600 mr-2" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M4 4a2 2 0 00-2 2v1h16V6a2 2 0 00-2-2H4z"/>
                      <path fillRule="evenodd" d="M18 9H2v5a2 2 0 002 2h12a2 2 0 002-2V9zM4 13a1 1 0 011-1h1a1 1 0 110 2H5a1 1 0 01-1-1zm5-1a1 1 0 100 2h1a1 1 0 100-2H9z" clipRule="evenodd"/>
                    </svg>
                    <span className="text-sm font-semibold text-purple-900">Cards</span>
                  </div>
                  <p className="text-xs text-purple-700">
                    Credit & Debit cards accepted
                  </p>
                </div>

                <div className="bg-linear-to-br from-green-50 to-green-100 p-4 rounded-lg border border-green-200">
                  <div className="flex items-center mb-2">
                    <svg className="w-5 h-5 text-green-600 mr-2" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M3 3a1 1 0 000 2v8a2 2 0 002 2h2.586l-1.293 1.293a1 1 0 101.414 1.414L10 15.414l2.293 2.293a1 1 0 001.414-1.414L12.414 15H15a2 2 0 002-2V5a1 1 0 100-2H3zm11.707 4.707a1 1 0 00-1.414-1.414L10 9.586 8.707 8.293a1 1 0 00-1.414 0l-2 2a1 1 0 101.414 1.414L8 10.414l1.293 1.293a1 1 0 001.414 0l4-4z" clipRule="evenodd"/>
                    </svg>
                    <span className="text-sm font-semibold text-green-900">Wallets</span>
                  </div>
                  <p className="text-xs text-green-700">
                    Google Pay, Apple Pay & more
                  </p>
                </div>

                <div className="bg-linear-to-br from-blue-50 to-blue-100 p-4 rounded-lg border border-blue-200">
                  <div className="flex items-center mb-2">
                    <svg className="w-5 h-5 text-blue-600 mr-2" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/>
                    </svg>
                    <span className="text-sm font-semibold text-blue-900">Secure</span>
                  </div>
                  <p className="text-xs text-blue-700">
                    Bank-level encryption
                  </p>
                </div>
              </div>
            </div>

            {/* Message Display */}
            {msg && (
              <div
                className={`mb-6 p-4 rounded-xl border ${
                  msg.includes("🎉")
                    ? "bg-green-50 text-green-800 border-green-200"
                    : "bg-red-50 text-red-800 border-red-200"
                }`}
              >
                <div className="flex items-start">
                  <svg
                    className={`w-5 h-5 mr-3 mt-0.5 ${
                      msg.includes("🎉") ? "text-green-600" : "text-red-600"
                    }`}
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    {msg.includes("🎉") ? (
                      <path
                        fillRule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                        clipRule="evenodd"
                      />
                    ) : (
                      <path
                        fillRule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                        clipRule="evenodd"
                      />
                    )}
                  </svg>
                  <p className="text-sm font-medium flex-1">{msg}</p>
                </div>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={!stripe || loading}
              className="w-full bg-linear-to-r from-blue-600 to-indigo-600 text-white font-bold py-4 px-6 rounded-xl hover:from-blue-700 hover:to-indigo-700 focus:outline-none focus:ring-4 focus:ring-blue-300 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
            >
              {loading ? (
                <span className="flex items-center justify-center">
                  <svg
                    className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
                  </svg>
                  Processing Payment...
                </span>
              ) : (
                <span className="flex items-center justify-center">
                  <svg
                    className="w-5 h-5 mr-2"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                    />
                  </svg>
                  Complete Payment Securely
                </span>
              )}
            </button>

            {/* Security Info */}
            <div className="mt-6 flex items-center justify-center space-x-6 text-sm text-gray-500">
              <div className="flex items-center">
                <svg
                  className="w-4 h-4 mr-1.5 text-gray-400"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z"
                    clipRule="evenodd"
                  />
                </svg>
                Secured by Stripe
              </div>
              <div className="flex items-center">
                <svg
                  className="w-4 h-4 mr-1.5 text-gray-400"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                    clipRule="evenodd"
                  />
                </svg>
                SSL Encrypted
              </div>
            </div>
          </form>
        </div>

        {/* Test Mode Notice */}
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-5 text-center mt-6">
          <div className="flex items-center justify-center mb-2">
            <svg
              className="w-5 h-5 text-yellow-600 mr-2"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                clipRule="evenodd"
              />
            </svg>
            <p className="text-sm text-yellow-800 font-semibold">
              🧪 Test Mode Active
            </p>
          </div>
          <div className="space-y-1 text-xs text-yellow-700">
            <p>
              <strong>Test Card:</strong> 4242 4242 4242 4242
            </p>
            <p>
              <strong>Expiry:</strong> Any future date | <strong>CVC:</strong>{" "}
              Any 3 digits
            </p>
          </div>
        </div>

        {/* Supported Payment Methods Footer */}
        <div className="mt-8 text-center">
          <p className="text-sm text-gray-500 mb-3">Supported Payment Methods</p>
          <div className="flex items-center justify-center space-x-4 flex-wrap gap-2">
            <div className="bg-white px-4 py-2 rounded-lg shadow-sm border border-gray-200">
              <span className="text-xs font-semibold text-gray-700">VISA</span>
            </div>
            <div className="bg-white px-4 py-2 rounded-lg shadow-sm border border-gray-200">
              <span className="text-xs font-semibold text-gray-700">
                Mastercard
              </span>
            </div>
            <div className="bg-white px-4 py-2 rounded-lg shadow-sm border border-gray-200">
              <span className="text-xs font-semibold text-gray-700">AMEX</span>
            </div>
            <div className="bg-white px-4 py-2 rounded-lg shadow-sm border border-gray-200">
              <span className="text-xs font-semibold text-gray-700">
                Google Pay
              </span>
            </div>
            <div className="bg-white px-4 py-2 rounded-lg shadow-sm border border-gray-200">
              <span className="text-xs font-semibold text-gray-700">
                Apple Pay
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Topup() {
  const [amount, setAmount] = useState("");
  const [clientSecret, setClientSecret] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const createPaymentIntent = async () => {
    if (!amount || parseFloat(amount) <= 0) {
      setError("Please enter a valid amount");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const { data } = await axios.post(
        "http://localhost:4000/payments/topup-prepaid",
        {
          organisationId: user.organisationId,
          amount: parseFloat(amount),
          customerName: user.name || "Test User",
          customerEmail: user.email,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      setClientSecret(data.client_secret);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to initialize payment");
    }

    setLoading(false);
  };

  const appearance = {
    theme: "stripe",
    variables: {
      colorPrimary: "#2563eb",
      colorBackground: "#ffffff",
      colorText: "#1F2937",
      colorDanger: "#EF4444",
      fontFamily: "system-ui, sans-serif",
      spacingUnit: "4px",
      borderRadius: "8px",
    },
    rules: {
      ".Tab": {
        border: "1px solid #e5e7eb",
        boxShadow: "0 1px 2px 0 rgba(0, 0, 0, 0.05)",
      },
      ".Tab:hover": {
        color: "#2563eb",
      },
      ".Tab--selected": {
        borderColor: "#2563eb",
        boxShadow: "0 0 0 1px #2563eb",
      },
    },
  };

  const options = {
    clientSecret,
    appearance,
  };

  if (!clientSecret) {
    return (
      <div className="min-h-screen bg-linear-to-br from-blue-50 via-white to-indigo-50 py-12 px-4">
        <div className="max-w-md mx-auto">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-linear-to-br from-blue-500 to-indigo-600 rounded-full mb-4">
              <svg
                className="w-8 h-8 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Enter Top-Up Amount
            </h1>
            <p className="text-gray-600">How much would you like to add?</p>
          </div>

          <div className="bg-white rounded-2xl shadow-xl p-8">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Amount (INR)
            </label>
            <div className="relative mb-6">
              <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-500 text-xl font-bold">
                ₹
              </span>
              <input
                type="number"
                className="w-full pl-10 pr-4 py-4 text-2xl font-bold border-2 border-gray-300 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-200 outline-none transition-all"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                min="1"
                step="0.01"
              />
            </div>

            {/* Quick Amount Buttons */}
            <div className="grid grid-cols-3 gap-3 mb-6">
              {[100, 500, 1000, 2000, 5000, 10000].map((quickAmount) => (
                <button
                  key={quickAmount}
                  onClick={() => setAmount(quickAmount.toString())}
                  className="py-3 px-4 bg-gray-100 hover:bg-blue-50 hover:border-blue-300 border-2 border-gray-200 rounded-lg font-semibold text-gray-700 hover:text-blue-600 transition-all"
                >
                  ₹{quickAmount}
                </button>
              ))}
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                {error}
              </div>
            )}

            <button
              onClick={createPaymentIntent}
              disabled={loading || !amount}
              className="w-full bg-linear-to-r from-blue-600 to-indigo-600 text-white font-bold py-4 px-6 rounded-xl hover:from-blue-700 hover:to-indigo-700 focus:outline-none focus:ring-4 focus:ring-blue-300 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
            >
              {loading ? "Initializing..." : "Continue to Payment"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <Elements stripe={stripePromise} options={options}>
      <TopupForm clientSecret={clientSecret} />
    </Elements>
  );
}
