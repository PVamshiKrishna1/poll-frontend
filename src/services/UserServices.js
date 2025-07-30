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

  async validateInstructorCode(code, role) {
    try {
      return apiClient.post("/validate-instructor-code", {
        instructorCode: code,
        role: role
      });
    } catch (error) {
      console.error("Error validating instructor code:", error.response?.data?.message || error.message);
      throw error;
    }
  },

  //login user (returns a session token upon success)
  loginUser(user) {
    return apiClient.post("/login", user)
      .then(response => {
        console.log("Login response from backend:", response.data);
        const fullUserData = response.data;

        if (!fullUserData || !fullUserData.token) {
          throw new Error("Invalid login response: Missing token");
        }
        const token = fullUserData.token;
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

    return {
      user: userRes.data
    };
  },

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

  // Add a new poll for the current user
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
  },

  // Get all students - optimized to use dedicated endpoint
  getAllStudents() {
    const token = localStorage.getItem("authToken");
    if (!token) throw new Error("No authentication token found.");

    return apiClient.get(`/users/students`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(response => response.data)
      .catch(error => {
        console.error("Error fetching students:", error.response?.data?.message || error.message);
        throw error;
      });
  },

  // Get users by role - fixed to work with actual backend routes
  async getUsersByRole(role) {
    const token = localStorage.getItem("authToken");
    if (!token) throw new Error("No authentication token found.");

    try {
      // Use the specific endpoint that exists in your backend
      if (role === 'Student') {
        const response = await apiClient.get(`/users/students`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        return response.data;
      } else {
        // For other roles, use the general /users endpoint and filter client-side
        const response = await apiClient.get(`/users`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        // Filter by role on the frontend
        return response.data.filter(user => user.role === role);
      }
    } catch (error) {
      console.error(`Error fetching ${role} users:`, error.response?.data?.message || error.message);
      throw error;
    }
  },

  // Get user statistics
  async getUserStats() {
    const token = localStorage.getItem("authToken");
    if (!token) throw new Error("No authentication token found.");

    try {
      const response = await apiClient.get("/user-stats", {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      console.error("Error fetching user stats:", error.response?.data?.message || error.message);
      throw error;
    }
  },

  // Get user by ID
  async getUserById(userId) {
    const token = localStorage.getItem("authToken");
    if (!token) throw new Error("No authentication token found.");

    try {
      const response = await apiClient.get(`/users/${userId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      console.error("Error fetching user by ID:", error.response?.data?.message || error.message);
      throw error;
    }
  },

  // Get user by email
  async getUserByEmail(email) {
    const token = localStorage.getItem("authToken");
    if (!token) throw new Error("No authentication token found.");

    try {
      const response = await apiClient.get(`/users/email/${email}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      console.error("Error fetching user by email:", error.response?.data?.message || error.message);
      throw error;
    }
  },

  // Update user by ID
  async updateUser(userId, userData) {
    const token = localStorage.getItem("authToken");
    if (!token) throw new Error("No authentication token found.");

    try {
      const response = await apiClient.put(`/users/${userId}`, userData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      console.error("Error updating user:", error.response?.data?.message || error.message);
      throw error;
    }
  },

  // Delete user by ID
  async deleteUser(userId) {
    const token = localStorage.getItem("authToken");
    if (!token) throw new Error("No authentication token found.");

    try {
      const response = await apiClient.delete(`/users/${userId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      console.error("Error deleting user:", error.response?.data?.message || error.message);
      throw error;
    }
  },

  // Delete all users (admin function)
  async deleteAllUsers() {
    const token = localStorage.getItem("authToken");
    if (!token) throw new Error("No authentication token found.");

    try {
      const response = await apiClient.delete(`/users`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      console.error("Error deleting all users:", error.response?.data?.message || error.message);
      throw error;
    }
  },

  // Search users (if you need this functionality)
  async searchUsers(query, role = null) {
    const token = localStorage.getItem("authToken");
    if (!token) throw new Error("No authentication token found.");

    try {
      let url = `/users/search?q=${encodeURIComponent(query)}`;
      if (role) {
        url += `&role=${role}`;
      }

      const response = await apiClient.get(url, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      console.error("Error searching users:", error.response?.data?.message || error.message);
      throw error;
    }
  }
};