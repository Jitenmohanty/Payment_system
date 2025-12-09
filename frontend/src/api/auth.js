import axios from "axios";

const AUTH_URL = "http://localhost:4001/auth";

export const login = (email, password) =>
  axios.post(`${AUTH_URL}/login`, { email, password });

export const registerOrg = (data) =>
  axios.post(`${AUTH_URL}/register`, data);
