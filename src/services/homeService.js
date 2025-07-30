import apiClient from "./services";

export default {
    // Get all available polls for students
    getAvailablePolls() {
        return apiClient
            .get("/polls")
            .then(res => res.data)
            .catch(error => {
                console.error("Error fetching available polls:", error.response?.data?.message || error.message);
                throw error;
            });
    },

    // Get ALL polls (not filtered) - needed for class-based filtering
    getAllPolls() {
        return apiClient
            .get("/polls")
            .then(res => res.data)
            .catch(error => {
                console.error("Error fetching all polls:", error.response?.data?.message || error.message);
                throw error;
            });
    },

    // NEW: Get classes that the current user (student) belongs to
    getUserClasses() {
        const token = localStorage.getItem("authToken");
        if (!token) {
            console.warn("No auth token found");
            return Promise.resolve([]);
        }

        return apiClient
            .get("/classes/user-classes", {
                headers: { Authorization: `Bearer ${token}` }
            })
            .then(res => res.data)
            .catch(error => {
                console.error("Error fetching user classes:", error.response?.data?.message || error.message);
                throw error;
            });
    },

    // Get a specific poll by ID
    getPollById(pollId) {
        return apiClient
            .get(`/polls/${pollId}`)
            .then(res => res.data)
            .catch(error => {
                console.error("Error fetching poll details:", error.response?.data?.message || error.message);
                throw error;
            });
    },

    submitPollResponse(pollId, responses) {
        const token = localStorage.getItem("authToken");

        // Prepare headers
        const headers = {
            'Content-Type': 'application/json'
        };

        // Add authorization header if token exists
        if (token) {
            headers.Authorization = `Bearer ${token}`;
        }

        return apiClient
            .post(`/polls/${pollId}/responses`, responses, { headers })
            .then((res) => res.data)
            .catch((error) => {
                console.error("Error submitting poll response:", error.response?.data?.message || error.message);
                throw error;
            });
    },

    // Get user information
    getUserInfo() {
        const storedUser = localStorage.getItem("user");
        return storedUser ? JSON.parse(storedUser) : null;
    },

    // Check if user is authenticated
    isAuthenticated() {
        return !!localStorage.getItem("authToken");
    },

    // Get polls filtered by visibility and status
    getStudentPolls() {
        return this.getAvailablePolls()
            .then(polls => {
                // Filter for polls that students can see
                return polls.filter(poll =>
                    poll.status !== 'Closed' &&
                    poll.visibility === 'All Participants'
                );
            })
            .catch(error => {
                console.error("Error filtering student polls:", error);
                throw error;
            });
    },

    // Validate poll access (check password if required)
    validatePollAccess(pollId, password = null) {
        const token = localStorage.getItem("authToken");
        if (!token) throw new Error("No authentication token found.");

        const payload = password ? { password } : {};

        return apiClient
            .post(`/polls/${pollId}/validate`, payload, {
                headers: { Authorization: `Bearer ${token}` }
            })
            .then(res => res.data)
            .catch(error => {
                console.error("Error validating poll access:", error.response?.data?.message || error.message);
                throw error;
            });
    },

    // Check if poll is accessible without password validation
    checkPollAccess(pollId) {
        return this.getPollById(pollId)
            .then(poll => {
                const now = new Date();
                const startTime = new Date(poll.startDateTime);

                return {
                    poll,
                    needsPassword: !!poll.password,
                    hasStarted: now >= startTime,
                    isActive: poll.status !== 'Closed'
                };
            })
            .catch(error => {
                console.error("Error checking poll access:", error);
                throw error;
            });
    }
};