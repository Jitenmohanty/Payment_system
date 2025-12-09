import axios from "axios";

const MAIN_URL = "http://localhost:4000";

export const createOrganisation = (token, payload) =>
  axios.post(`${MAIN_URL}/admin/organisation/create`, payload, {
    headers: { Authorization: `Bearer ${token}` }
  });

export const getBalance = (token, organisationId) =>
  axios.get(`${MAIN_URL}/payments/balance/${organisationId}`, {
    headers: { Authorization: `Bearer ${token}` }
  });
