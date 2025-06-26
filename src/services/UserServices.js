import apiClient from "./services";

export default {

  getUser() {
    return apiClient.get("/users")
      .catch(error => {
        console.error("Error fetching user data:", error.response?.data?.message || error.message);
        throw error;
      });
  },

  //Add a new user (sign up)
  addUser(user) {
    return apiClient.post("/users", user)
      .then(response => {
        console.log("User created successfully:", response.data);
        return response.data;
      })
      .catch(error => {
        console.error("Error creating user:", error.response?.data?.message || error.message);
        throw error;
      });
  },

  //login user (returns a session token upon success)
  loginUser(user) {
    return apiClient.post("/login", user)
      .then(response => {
        console.log("Login response from backend:", response.data);

        // The entire response.data is user + token inside it
        const fullUserData = response.data;

        if (!fullUserData || !fullUserData.token) {
          throw new Error("Invalid login response: Missing token");
        }

        // Extract token
        const token = fullUserData.token;

        // Remove token from user object to avoid confusion (optional)
        const { token: _token, ...userData } = fullUserData;

        return {
          user: userData,
          token: token,
        };
      });
  },

  //Logout user securely
  logoutUser() {
    const token = localStorage.getItem("authToken");
    if (!token) return Promise.reject(new Error("No authentication token found."));

    return apiClient.post("/logout", {}, {
      headers: { Authorization: `Bearer ${token}` },
    }).then(() => {
      localStorage.removeItem("user");
      localStorage.removeItem("authToken");
    });
  },

  async getUserProfile() {
    const storedUser = JSON.parse(localStorage.getItem("user"));
    const token = localStorage.getItem("authToken");

    if (!storedUser?.email || !token) {
      throw new Error("Missing user or token");
    }

    const userRes = await apiClient.get(`/users/email/${storedUser.email}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const genreRes = await apiClient.get(`/userGenres/${storedUser.email}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    return {
      user: userRes.data,
      genres: genreRes.data || [],
    };
  },

  // Get polls created by a specific user (updated from getUserBooks)
  async getUserPolls(email) {
    const token = localStorage.getItem("authToken");

    if (!token) {
      throw new Error("No authentication token found");
    }

    return apiClient.get(`/user/polls/${email}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  },

  // Get polls for the currently logged-in user (updated from getMyBooks)
  async getMyPolls() {
    const storedUser = JSON.parse(localStorage.getItem("user"));
    const token = localStorage.getItem("authToken");

    if (!storedUser?.email || !token) {
      throw new Error("Missing user or token");
    }

    return apiClient.get(`/user/polls/${storedUser.email}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  },

  // Add a new poll for the current user (updated from addUserBook)
  async addUserPoll(pollData) {
    const storedUser = JSON.parse(localStorage.getItem("user"));
    const token = localStorage.getItem("authToken");

    if (!storedUser?.email || !token) {
      throw new Error("Missing user or token");
    }

    // Add the user's email as createdBy
    const pollWithUser = {
      ...pollData,
      createdBy: storedUser.email
    };

    return apiClient.post(`/user/polls`, pollWithUser, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  },

  // Update user profile
  updateUserProfile(updatedUser) {
    const token = localStorage.getItem("authToken");

    return apiClient.put(`/profile`, updatedUser, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }
};