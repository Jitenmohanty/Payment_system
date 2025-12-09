import axios from "axios";

const MAIN_URL = "http://localhost:4000";

// ✅ Step 1: Create SetupIntent
export const createSubscription = (token, data) =>
  axios.post(`${MAIN_URL}/subscription/create-subscription`, data, {
    headers: { Authorization: `Bearer ${token}` }
  });

// ✅ Step 2: Finalize subscription + get invoice clientSecret
export const confirmSubscription = (token, data) =>
  axios.post(`${MAIN_URL}/subscription/confirm-subscription`, data, {
    headers: { Authorization: `Bearer ${token}` }
  });
