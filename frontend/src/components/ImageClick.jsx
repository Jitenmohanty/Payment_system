import axios from "axios";
import { useState, useEffect } from "react";
import { getBalance } from "../api/organisation";

export default function ImageClick() {
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user"));

  const [loading, setLoading] = useState(false);
  const [balance, setBalance] = useState(null);
  const [clickHistory, setClickHistory] = useState([]);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    fetchBalance();
  }, []);

  const fetchBalance = async () => {
    try {
      const res = await getBalance(token, user.organisationId);
      setBalance(res.data);
    } catch (err) {
      console.error("Failed to fetch balance:", err);
    }
  };

  const click = async () => {
    setLoading(true);
    setMessage(null);

    try {
      const res = await axios.post(
        "http://localhost:4000/images/click",
        { imageCollectionId: 1 },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      // Add to history
      setClickHistory((prev) => [
        {
          time: new Date().toISOString(),
          cost: balance?.pricePerImage || 0,
          status: "success",
        },
        ...prev.slice(0, 9), // Keep last 10
      ]);

      // Update balance
      await fetchBalance();

      setMessage({
        type: "success",
        text: `✅ Image processed successfully! Cost: $${balance?.pricePerImage}`,
      });
    } catch (err) {
      if (err.response) {
        const { message } = err.response.data;
        setMessage({
          type: "error",
          text: message || "Failed to process image",
        });
      } else {
        console.error("Unexpected Error:", err);
        setMessage({
          type: "error",
          text: "Something went wrong. Please try again.",
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-purple-50 via-white to-indigo-50 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Image Processing
          </h1>
          <p className="text-gray-600">
            Test image click billing and monitor your balance
          </p>
        </div>

        {/* Balance Card */}
        {balance && (
          <div className="bg-linear-to-br from-purple-600 to-indigo-600 rounded-2xl shadow-xl p-6 text-white mb-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-purple-100 text-sm font-medium mb-1">
                  Current Balance
                </p>
                <p className="text-4xl font-bold">${balance.prepaidBalance}</p>
              </div>
              <div className="text-right">
                <p className="text-purple-100 text-sm font-medium mb-1">
                  Price Per Image
                </p>
                <p className="text-2xl font-bold">${balance.pricePerImage}</p>
              </div>
            </div>

            {/* Balance Warning */}
            {parseFloat(balance.prepaidBalance) <
              parseFloat(balance.minimumBalance) && (
              <div className="mt-4 bg-yellow-500/20 border border-yellow-400/50 rounded-lg p-3 flex items-start">
                <svg
                  className="w-5 h-5 text-yellow-300 mr-2 mt-0.5 shrink-0"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                    clipRule="evenodd"
                  />
                </svg>
                <div>
                  <p className="text-sm font-semibold text-yellow-100">
                    Low Balance Warning
                  </p>
                  <p className="text-xs text-yellow-200 mt-1">
                    Balance below minimum threshold ($
                    {balance.minimumBalance}). Please top up soon.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Main Action Card */}
        <div className="bg-white rounded-2xl shadow-xl p-8 mb-6">
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-linear-to-br from-purple-100 to-indigo-100 rounded-full mb-4">
              <svg
                className="w-10 h-10 text-purple-600"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              Process Image
            </h2>
            <p className="text-gray-600">
              Click the button below to simulate image processing
            </p>
          </div>

          {/* Message Display */}
          {message && (
            <div
              className={`mb-6 p-4 rounded-xl border ${
                message.type === "success"
                  ? "bg-green-50 text-green-800 border-green-200"
                  : "bg-red-50 text-red-800 border-red-200"
              }`}
            >
              <div className="flex items-start">
                <svg
                  className={`w-5 h-5 mr-3 mt-0.5 shrink-0 ${
                    message.type === "success"
                      ? "text-green-600"
                      : "text-red-600"
                  }`}
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  {message.type === "success" ? (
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
                <p className="text-sm font-medium flex-1">{message.text}</p>
              </div>
            </div>
          )}

          {/* Action Button */}
          <button
            onClick={click}
            disabled={loading}
            className="w-full bg-linear-to-r from-purple-600 to-indigo-600 text-white font-bold py-4 px-6 rounded-xl hover:from-purple-700 hover:to-indigo-700 focus:outline-none focus:ring-4 focus:ring-purple-300 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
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
                Processing...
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
                    d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122"
                  />
                </svg>
                Click to Process Image
              </span>
            )}
          </button>

          <p className="text-center text-sm text-gray-500 mt-4">
            Each click costs ${balance?.pricePerImage || "0.00"}
          </p>
        </div>

        {/* Click History */}
        {clickHistory.length > 0 && (
          <div className="bg-white rounded-2xl shadow-xl p-6">
            <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
              <svg
                className="w-5 h-5 mr-2 text-purple-600"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z"
                  clipRule="evenodd"
                />
              </svg>
              Recent Activity
            </h3>
            <div className="space-y-3">
              {clickHistory.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors duration-200"
                >
                  <div className="flex items-center">
                    <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center mr-3">
                      <svg
                        className="w-5 h-5 text-green-600"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        Image Processed
                      </p>
                      <p className="text-xs text-gray-500">
                        {new Date(item.time).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <span className="text-sm font-bold text-purple-600">
                    -${item.cost}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
