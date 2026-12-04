import api from "../lib/axios";

export const getApiInfo = async () => {
  const response = await api.get("/");

  return response.data;
};

export const checkApiHealth = async () => {
  const response = await api.get("/health/ready");

  return response.data;
};
