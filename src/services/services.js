import axios from "axios";

let baseurl = "";
if (process.env.NODE_ENV === "development") {
  baseurl = "http://localhost:3201/pollapi/";
} else {
  baseurl = "/pollapi/";
}

const apiClient = axios.create({
  baseURL: baseurl,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
    "X-Requested-With": "XMLHttpRequest",
  },
  transformRequest: (data, headers) => {
    let token = null;
    if (localStorage.getItem("user") !== null) {
      try {
        token = JSON.parse(localStorage.getItem("user")).token;
      } catch (e) {

      }
    }
    if (token) {
      headers["Authorization"] = "Bearer " + token;
    }
    return JSON.stringify(data);
  },
  transformResponse: function (data) {
    try {
      data = JSON.parse(data);
    } catch (err) {
    }
    if (data && !data.success && data.code === "expired-session") {
      localStorage.removeItem("user");
    }
    return data;
  },
});

export default apiClient;
