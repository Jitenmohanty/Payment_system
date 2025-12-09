import axios from "axios";
const MAIN_URL = "http://localhost:4000";

export const topupPrepaid = (token, payload) =>
  axios.post(`${MAIN_URL}/payments/topup-prepaid`, payload, {
    headers: { Authorization: `Bearer ${token}` },
  });


export const getLastRecharge = (token, organisationId) =>
  axios.get(
    `${MAIN_URL}/payments/last-recharge/${organisationId}`,
    { headers: { Authorization: `Bearer ${token}` } }
  );