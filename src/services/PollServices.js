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
            .patch(`/polls/${pollId}/archive`, {}, {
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

    // Start real-time results viewing (FOR INSTRUCTORS)
    startRealTimeResults(pollId, onResultsUpdate, onConnectedClientsUpdate = null) {
        console.log(`[pollService] Starting real-time results for poll ${pollId}`);
        socketService.connect();
        socketService.joinPollResultsRoom(pollId);

        // Listen for connected clients updates
        socketService.on('connected_clients', (data) => {
            console.log(`[pollService] Connected clients for poll ${pollId}:`, data.clients);
            if (onConnectedClientsUpdate) {
                onConnectedClientsUpdate(data.clients);
            }
        });

        // Listen for poll results updates
        socketService.onPollResultsUpdate((data) => {
            console.log(`[pollService] Poll results update received for poll ${pollId}:`, data);
            onResultsUpdate(data);
        });

        // Listen for real-time answer submissions
        socketService.onStudentAnswerSubmitted((data) => {
            console.log(`[pollService] Student answer submitted in real-time:`, data);
            // This will trigger a results refresh automatically
        });
    },

    // Stop real-time results viewing
    stopRealTimeResults(pollId) {
        console.log(`[pollService] Stopping real-time results for poll ${pollId}`);

        // Leave the poll results room
        socketService.leavePollResultsRoom(pollId);
        console.log(`[pollService] Left poll results room for poll ${pollId}`);

        // Remove all listeners
        socketService.offPollResultsUpdate();
        socketService.offConnectedClientsUpdate();
        socketService.offStudentAnswerSubmitted();
        console.log(`[pollService] Removed all listeners for poll ${pollId}`);
    },

    // Start participating in poll/quiz (FOR STUDENTS)
    startPollParticipation(pollId, userInfo) {
        console.log(`[pollService] Starting poll participation for poll ${pollId}`, userInfo);
        socketService.connect();

        // Join the poll room as a participant
        socketService.emit('join_poll_participation', {
            pollId,
            userInfo: {
                name: userInfo.name || userInfo.firstName || 'Anonymous',
                email: userInfo.email,
                id: userInfo.id
            }
        });
    },

    // Submit individual question answer in real-time (FOR STUDENTS)
    submitQuestionAnswer(pollId, questionIndex, answer, userInfo) {
        console.log(`[pollService] Submitting answer for poll ${pollId}, question ${questionIndex}:`, answer);

        // Submit via socket for real-time updates
        socketService.submitStudentAnswer(pollId, questionIndex, answer);

        // Also submit to API for persistence
        const token = localStorage.getItem("authToken");
        if (token) {
            return apiClient
                .post(`/polls/${pollId}/question-response`, {
                    questionIndex,
                    answer,
                    userInfo
                }, {
                    headers: { Authorization: `Bearer ${token}` }
                })
                .then(res => {
                    console.log(`[pollService] Question answer saved to database for poll ${pollId}`);
                    return res.data;
                })
                .catch(error => {
                    console.error(`[pollService] Error saving question answer:`, error);
                    // Don't throw error here, socket submission is primary
                    return null;
                });
        }

        return Promise.resolve(null);
    },

    // Stop participating in poll/quiz
    stopPollParticipation(pollId) {
        console.log(`[pollService] Stopping poll participation for poll ${pollId}`);
        socketService.emit('leave_poll_participation', { pollId });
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

    // Final submission when poll/quiz is completed (FOR STUDENTS)
    async submitPollCompletion(pollId, allResponses) {
        console.log(`[pollService] Submitting final poll completion for poll ${pollId}`, allResponses);
        const token = localStorage.getItem("authToken");
        if (!token) throw new Error("No authentication token found.");

        // Submit final completion to database
        const result = await apiClient
            .post(`/polls/${pollId}/complete`, { responses: allResponses }, {
                headers: { Authorization: `Bearer ${token}` }
            })
            .then(res => {
                console.log(`[pollService] Poll completion submitted successfully for poll ${pollId}`);
                return res.data;
            })
            .catch(error => {
                console.error(`[pollService] Error submitting poll completion for poll ${pollId}:`, error.response?.data?.message || error.message);
                throw error;
            });

        // Emit final completion event via socket
        console.log(`[pollService] Emitting 'poll_completed' event for poll ${pollId}`);
        socketService.emit('poll_completed', {
            pollId,
            responses: allResponses,
            timestamp: new Date().toISOString()
        });

        // Leave the poll participation
        this.stopPollParticipation(pollId);

        return result;
    },

    // Legacy method for backward compatibility
    async submitQuizResponses(pollId, responses) {
        console.log(`[pollService] [LEGACY] Submitting quiz responses for poll ${pollId}`, responses);
        return this.submitPollCompletion(pollId, responses);
    },

    async getQuizResults(quizId) {
        console.log(`[pollService] Fetching quiz results for quiz ${quizId}`);
        return this.getPollResults(quizId);
    }
};