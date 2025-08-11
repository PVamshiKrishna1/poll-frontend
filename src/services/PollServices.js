import apiClient from "./services";
import socketService from "./socketService";

export default {
    getAllPolls() {
        console.log('[pollService] Fetching all polls');
        return apiClient
            .get("/polls")
            .then(res => {
                console.log('[pollService] Fetched all polls successfully');
                return res.data;
            })
            .catch(error => {
                console.error("[pollService] Error fetching polls:", error.response?.data?.message || error.message);
                throw error;
            });
    },

    getPollsByUser(email) {
        console.log(`[pollService] Fetching polls for user: ${email}`);
        const token = localStorage.getItem("authToken");
        if (!token) throw new Error("No authentication token found.");
        return apiClient
            .get(`/user/polls/${email}`, {
                headers: { Authorization: `Bearer ${token}` }
            })
            .then(res => {
                console.log(`[pollService] Fetched polls for user: ${email}`);
                return res.data;
            })
            .catch(error => {
                console.error("[pollService] Error fetching user's polls:", error.response?.data?.message || error.message);
                throw error;
            });
    },

    async getUserClasses() {
        console.log('[pollService] Fetching user classes');
        const user = JSON.parse(localStorage.getItem("user"));
        if (!user?.email) throw new Error("User information not available.");

        const token = localStorage.getItem("authToken");
        if (!token) throw new Error("No authentication token found.");

        return apiClient
            .get(`/classes/members/${user.email}`, { headers: { Authorization: `Bearer ${token}` } })
            .then(res => {
                console.log('[pollService] Fetched user classes successfully');
                return res.data;
            })
            .catch(error => {
                console.error("[pollService] Error fetching user classes:", error.response?.data?.message || error.message);
                throw error;
            });
    },

    async addPoll(pollData) {
        console.log('[pollService] Adding new poll:', pollData);
        const storedUser = JSON.parse(localStorage.getItem("user"));
        const token = localStorage.getItem("authToken");
        if (!storedUser?.email || !token) throw new Error("Missing user or token");

        const { startDate, startTime, ...rest } = pollData;
        if (!startDate || !startTime) throw new Error("Start date and time are required");

        const startDateTime = `${startDate}T${startTime}:00`;
        const payload = {
            ...rest,
            startDateTime,
            createdBy: storedUser.email,
            type: pollData.type || 'poll'
        };

        return apiClient
            .post("/polls", payload, {
                headers: { Authorization: `Bearer ${token}` }
            })
            .then(res => {
                console.log('[pollService] Poll added successfully');
                return res.data;
            })
            .catch(error => {
                console.error("[pollService] Error creating poll:", error.response?.data?.message || error.message);
                throw error;
            });
    },

    updatePoll(pollId, pollData) {
        console.log(`[pollService] Updating poll ${pollId}`, pollData);
        const token = localStorage.getItem("authToken");
        if (!token) throw new Error("No authentication token found.");

        const { startDate, startTime, ...rest } = pollData;
        if (!startDate || !startTime) throw new Error("Start date and time are required");

        const startDateTime = `${startDate}T${startTime}:00`;
        const payload = {
            ...rest,
            startDateTime,
            type: pollData.type || 'poll'
        };

        return apiClient
            .put(`/polls/${pollId}`, payload, {
                headers: { Authorization: `Bearer ${token}` }
            })
            .then(res => {
                console.log(`[pollService] Poll ${pollId} updated successfully`);
                return res.data;
            })
            .catch(error => {
                console.error(`[pollService] Error updating poll ${pollId}:`, error.response?.data?.message || error.message);
                throw error;
            });
    },

    deletePoll(pollId) {
        console.log(`[pollService] Deleting poll ${pollId}`);
        const token = localStorage.getItem("authToken");
        if (!token) throw new Error("No authentication token found.");
        return apiClient
            .delete(`/polls/${pollId}`, {
                headers: { Authorization: `Bearer ${token}` }
            })
            .then(() => {
                console.log(`[pollService] Poll ${pollId} deleted successfully`);
            })
            .catch(error => {
                console.error(`[pollService] Error deleting poll ${pollId}:`, error.response?.data?.message || error.message);
                throw error;
            });
    },

    archivePoll(pollId) {
        console.log(`[pollService] Archiving poll ${pollId}`);
        const token = localStorage.getItem("authToken");
        if (!token) throw new Error("No authentication token found.");
        return apiClient
            .put(`/polls/${pollId}/archive`, {}, {
                headers: { Authorization: `Bearer ${token}` }
            })
            .then(res => {
                console.log(`[pollService] Poll ${pollId} archived successfully`);
                return res.data;
            })
            .catch(error => {
                console.error(`[pollService] Error archiving poll ${pollId}:`, error.response?.data?.message || error.message);
                throw error;
            });
    },

    reactivatePoll(pollId) {
        console.log(`[pollService] Reactivating poll ${pollId}`);
        const token = localStorage.getItem("authToken");
        if (!token) throw new Error("No authentication token found.");
        return apiClient
            .put(`/polls/${pollId}/reactivate`, {}, {
                headers: { Authorization: `Bearer ${token}` }
            })
            .then(res => {
                console.log(`[pollService] Poll ${pollId} reactivated successfully`);
                return res.data;
            })
            .catch(error => {
                console.error(`[pollService] Error reactivating poll ${pollId}:`, error.response?.data?.message || error.message);
                throw error;
            });
    },

    getPollResults(pollId) {
        console.log(`[pollService] Fetching results for poll ${pollId}`);
        const token = localStorage.getItem("authToken");
        if (!token) throw new Error("No authentication token found.");
        return apiClient
            .get(`/polls/${pollId}/results`, {
                headers: { Authorization: `Bearer ${token}` }
            })
            .then(res => {
                console.log(`[pollService] Results fetched for poll ${pollId}`);
                return res.data;
            })
            .catch(error => {
                console.error(`[pollService] Error fetching poll results for ${pollId}:`, error.response?.data?.message || error.message);
                throw error;
            });
    },

    // Start real-time results viewing
    startRealTimeResults(pollId, onResultsUpdate) {
        socketService.connect();
        socketService.joinPollResultsRoom(pollId);

        socketService.on('connected_clients', (data) => {
            console.log('These are the clients that are connected right now:', data.clients);
        });

        socketService.onPollResultsUpdate((data) => {
            onResultsUpdate(data);
        });
    },

    stopRealTimeResults(pollId) {
        console.log(`[pollService] Stopping real-time results for poll ${pollId}`);

        socketService.leavePollResultsRoom(pollId);
        console.log(`[pollService] Left poll results room for poll ${pollId}`);

        socketService.offPollResultsUpdate();
        console.log(`[pollService] Removed poll results update listener for poll ${pollId}`);
    },

    generatePollWithAI(message, type = 'poll') {
        console.log('[pollService] Generating poll with AI:', message, 'Type:', type);
        const token = localStorage.getItem("authToken");
        if (!token) throw new Error("No authentication token found.");
        return apiClient
            .post("/ai/generate-poll", {
                message,
                type
            }, {
                headers: { Authorization: `Bearer ${token}` }
            })
            .then(res => {
                console.log('[pollService] AI poll generation successful');
                return res.data;
            })
            .catch(error => {
                console.error("[pollService] Error generating poll with AI:", error.response?.data?.message || error.message);
                throw error;
            });
    },

    generateQuizWithAI(message) {
        return this.generatePollWithAI(message, 'quiz');
    },

    async getStudentPolls() {
        console.log('[pollService] Fetching student polls');
        try {
            const [polls, userClasses] = await Promise.all([this.getAllPolls(), this.getUserClasses()]);

            const filteredPolls = polls.filter(poll => {
                const pollIsVisibleToClassMembers = userClasses.some(classInfo =>
                    classInfo.id === poll.classId
                );

                return (
                    poll.status !== 'Closed' &&
                    (poll.visibility === 'All Participants' || pollIsVisibleToClassMembers)
                );
            });
            console.log('[pollService] Filtered student polls successfully');
            return filteredPolls;
        } catch (error) {
            console.error("[pollService] Error filtering student polls:", error);
            throw error;
        }
    },

    async getPollsByType(type) {
        console.log(`[pollService] Fetching polls of type: ${type}`);
        try {
            const allPolls = await this.getAllPolls();
            const filteredPolls = allPolls.filter(poll => poll.type === type);
            console.log(`[pollService] Fetched ${filteredPolls.length} polls of type ${type}`);
            return filteredPolls;
        } catch (error) {
            console.error(`[pollService] Error fetching ${type}s:`, error);
            throw error;
        }
    },

    async getUserPollsByType(email, type) {
        console.log(`[pollService] Fetching user's polls of type: ${type} for user: ${email}`);
        try {
            const userPolls = await this.getPollsByUser(email);
            const filteredPolls = userPolls.filter(poll => poll.type === type);
            console.log(`[pollService] Fetched ${filteredPolls.length} user's polls of type ${type}`);
            return filteredPolls;
        } catch (error) {
            console.error(`[pollService] Error fetching user's ${type}s:`, error);
            throw error;
        }
    },

    // Submit quiz responses with socket and logs
    async submitQuizResponses(pollId, responses) {
        console.log(`[pollService] Submitting quiz responses for poll ${pollId}`, responses);
        const token = localStorage.getItem("authToken");
        if (!token) throw new Error("No authentication token found.");

        // Submit to database via API
        const result = await apiClient
            .post(`/polls/${pollId}/responses`, { responses }, {
                headers: { Authorization: `Bearer ${token}` }
            })
            .then(res => {
                console.log(`[pollService] Quiz responses submitted successfully for poll ${pollId}`);
                return res.data;
            })
            .catch(error => {
                console.error(`[pollService] Error submitting quiz responses for poll ${pollId}:`, error.response?.data?.message || error.message);
                throw error;
            });

        // Emit to Socket.IO for real-time updates with log
        console.log(`[pollService] Emitting 'quiz_submitted' event for poll ${pollId}`);
        socketService.emit('quiz_submitted', {
            pollId,
            responses,
            timestamp: new Date().toISOString()
        });

        return result;
    },

    async getQuizResults(quizId) {
        console.log(`[pollService] Fetching quiz results for quiz ${quizId}`);
        return this.getPollResults(quizId);
    }
};
