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

    // STUDENT FUNCTIONS - Socket Only for Real-time Experience
    async submitQuestionAnswer(pollId, questionIndex, answer, userInfo) {
        console.log(`[homeService] Submitting answer for poll ${pollId}, question ${questionIndex}:`, answer);

        // Only use socket for students - real-time submission
        socketService.connect();
        socketService.submitStudentAnswer(pollId, questionIndex, answer);

        console.log(`[homeService] Answer sent via socket for poll ${pollId}`);
        return Promise.resolve({ success: true });
    },

    async markPollAsCompleted(pollId) {
        console.log(`[homeService] Marking poll ${pollId} as completed`);

        const userInfo = this.getUserInfo();

        // Emit completion event via socket for students
        socketService.emit('poll_completed', {
            pollId,
            userInfo: {
                name: userInfo?.firstName || userInfo?.name || 'Anonymous',
                email: userInfo?.email,
                id: userInfo?.id
            },
            timestamp: new Date().toISOString()
        });

        console.log(`[homeService] Poll ${pollId} completion sent via socket`);
        return Promise.resolve({ success: true });
    },

    // INSTRUCTOR FUNCTIONS - HTTP API for Persistent Data Access
    getPollResults(pollId) {
        const token = localStorage.getItem("authToken");
        if (!token) {
            console.warn("No auth token found for fetching results");
            return Promise.reject(new Error("Authentication required"));
        }

        console.log(`[homeService] Fetching results for poll ${pollId}`);
        return apiClient
            .get(`/polls/${pollId}/results`, {
                headers: { Authorization: `Bearer ${token}` }
            })
            .then(res => {
                console.log(`[homeService] Poll results fetched successfully for poll ${pollId}`);
                return res.data;
            })
            .catch(error => {
                console.error("Error fetching poll results:", error.response?.data?.message || error.message);
                throw error;
            });
    },

    getPollScores(pollId) {
        const token = localStorage.getItem("authToken");
        if (!token) {
            console.warn("No auth token found for fetching scores");
            return Promise.reject(new Error("Authentication required"));
        }

        console.log(`[homeService] Fetching scores for poll ${pollId}`);
        return apiClient
            .get(`/polls/${pollId}/scores`, {
                headers: { Authorization: `Bearer ${token}` }
            })
            .then(res => {
                console.log(`[homeService] Poll scores fetched successfully for poll ${pollId}`);
                return res.data;
            })
            .catch(error => {
                console.error("Error fetching poll scores:", error.response?.data?.message || error.message);
                // If scores endpoint doesn't exist, try to get results and calculate client-side
                return this.getPollResults(pollId);
            });
    },

    // LEGACY FUNCTION - Keep for backward compatibility but use HTTP API
    async submitPollResponse(pollId, responses) {
        const token = localStorage.getItem("authToken");

        const headers = {
            'Content-Type': 'application/json'
        };

        if (token) {
            headers.Authorization = `Bearer ${token}`;
        }

        try {
            const result = await apiClient
                .post(`/polls/${pollId}/responses`, responses, { headers })
                .then((res) => res.data);

            // Also emit via socket for real-time updates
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

    // SOCKET CONNECTION MANAGEMENT
    initializeSocketConnection(pollId) {
        console.log(`[homeService] Initializing socket connection for poll ${pollId}`);
        socketService.connect();

        const userInfo = this.getUserInfo();
        socketService.joinPollParticipation(pollId, {
            name: userInfo?.firstName || userInfo?.name || 'Anonymous',
            email: userInfo?.email,
            id: userInfo?.id
        });
    },

    disconnectSocket(pollId = null) {
        console.log(`[homeService] Disconnecting socket${pollId ? ` for poll ${pollId}` : ''}`);
        if (pollId) {
            socketService.leavePollParticipation(pollId);
        }
        socketService.disconnect();
    },

    // UTILITY FUNCTIONS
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