import axios from "axios";

const MAIN_URL = "http://localhost:4000";

export const clickImage = (token, imageCollectionId) =>
  axios.post(
    `${MAIN_URL}/images/click`,
    { imageCollectionId },
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );
