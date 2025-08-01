import apiClient from "./services";
import socketService from "./socketService";

export default {
    getAvailablePolls() {
        return apiClient
            .get("/polls")
            .then(res => res.data)
            .catch(error => {
                console.error("Error fetching available polls:", error.response?.data?.message || error.message);
                throw error;
            });
    },

    getAllPolls() {
        return apiClient
            .get("/polls")
            .then(res => res.data)
            .catch(error => {
                console.error("Error fetching all polls:", error.response?.data?.message || error.message);
                throw error;
            });
    },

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

    getPollById(pollId) {
        return apiClient
            .get(`/polls/${pollId}`)
            .then(res => res.data)
            .catch(error => {
                console.error("Error fetching poll details:", error.response?.data?.message || error.message);
                throw error;
            });
    },

    // Updated submitPollResponse with Socket.IO integration
    async submitPollResponse(pollId, responses) {
        const token = localStorage.getItem("authToken");

        const headers = {
            'Content-Type': 'application/json'
        };

        if (token) {
            headers.Authorization = `Bearer ${token}`;
        }

        try {
            // Submit to database via API
            const result = await apiClient
                .post(`/polls/${pollId}/responses`, responses, { headers })
                .then((res) => res.data);

            // Emit to Socket.IO for real-time updates
            socketService.connect();
            socketService.emit('poll_response_submitted', {
                pollId,
                responses: responses.responses,
                timestamp: new Date().toISOString(),
                userId: this.getUserInfo()?.id || 'anonymous'
            });

            return result;
        } catch (error) {
            console.error("Error submitting poll response:", error.response?.data?.message || error.message);
            throw error;
        }
    },

    // Updated: Submit individual answer with real-time update
    async submitIndividualAnswer(pollId, questionIndex, answer) {
        // Emit immediately to Socket.IO for real-time updates
        socketService.connect();
        socketService.submitStudentAnswer(pollId, questionIndex, answer);

        // You might want to also save to database immediately or batch them
        // This depends on your backend implementation
    },

    getUserInfo() {
        const storedUser = localStorage.getItem("user");
        return storedUser ? JSON.parse(storedUser) : null;
    },

    isAuthenticated() {
        return !!localStorage.getItem("authToken");
    },

    getStudentPolls() {
        return this.getAvailablePolls()
            .then(polls => {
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