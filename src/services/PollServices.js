import apiClient from "./services";

export default {
    getAllPolls() {
        return apiClient
            .get("/polls")
            .then(res => res.data)
            .catch(error => {
                console.error("Error fetching polls:", error.response?.data?.message || error.message);
                throw error;
            });
    },

    getPollsByUser(email) {
        const token = localStorage.getItem("authToken");
        if (!token) throw new Error("No authentication token found.");
        return apiClient
            .get(`/user/polls/${email}`, {
                headers: { Authorization: `Bearer ${token}` }
            })
            .then(res => res.data)
            .catch(error => {
                console.error("Error fetching user's polls:", error.response?.data?.message || error.message);
                throw error;
            });
    },

    async getUserClasses() {
        const user = JSON.parse(localStorage.getItem("user"));
        if (!user?.email) throw new Error("User information not available.");

        const token = localStorage.getItem("authToken");
        if (!token) throw new Error("No authentication token found.");

        return apiClient
            .get(`/classes/members/${user.email}`, { headers: { Authorization: `Bearer ${token}` } })
            .then(res => res.data)
            .catch(error => {
                console.error("Error fetching user classes:", error.response?.data?.message || error.message);
                throw error;
            });
    },

    async addPoll(pollData) {
        const storedUser = JSON.parse(localStorage.getItem("user"));
        const token = localStorage.getItem("authToken");
        if (!storedUser?.email || !token) throw new Error("Missing user or token");
        const { startDate, startTime, ...rest } = pollData;
        if (!startDate || !startTime) throw new Error("Start date and time are required");
        const startDateTime = `${startDate}T${startTime}:00`;
        const payload = { ...rest, startDateTime, createdBy: storedUser.email };
        return apiClient
            .post("/polls", payload, {
                headers: { Authorization: `Bearer ${token}` }
            })
            .then(res => res.data)
            .catch(error => {
                console.error("Error creating poll:", error.response?.data?.message || error.message);
                throw error;
            });
    },

    updatePoll(pollId, pollData) {
        const token = localStorage.getItem("authToken");
        if (!token) throw new Error("No authentication token found.");
        const { startDate, startTime, ...rest } = pollData;
        if (!startDate || !startTime) throw new Error("Start date and time are required");
        const startDateTime = `${startDate}T${startTime}:00`;
        const payload = { ...rest, startDateTime };
        return apiClient
            .put(`/polls/${pollId}`, payload, {
                headers: { Authorization: `Bearer ${token}` }
            })
            .then(res => res.data)
            .catch(error => {
                console.error("Error updating poll:", error.response?.data?.message || error.message);
                throw error;
            });
    },

    deletePoll(pollId) {
        const token = localStorage.getItem("authToken");
        if (!token) throw new Error("No authentication token found.");
        return apiClient
            .delete(`/polls/${pollId}`, {
                headers: { Authorization: `Bearer ${token}` }
            })
            .catch(error => {
                console.error("Error deleting poll:", error.response?.data?.message || error.message);
                throw error;
            });
    },

    archivePoll(pollId) {
        const token = localStorage.getItem("authToken");
        if (!token) throw new Error("No authentication token found.");
        return apiClient
            .patch(`/polls/${pollId}/archive`, {}, {
                headers: { Authorization: `Bearer ${token}` }
            })
            .then(res => res.data)
            .catch(error => {
                console.error("Error archiving poll:", error.response?.data?.message || error.message);
                throw error;
            });
    },

    getPollResults(pollId) {
        const token = localStorage.getItem("authToken");
        if (!token) throw new Error("No authentication token found.");
        return apiClient
            .get(`/polls/${pollId}/results`, {
                headers: { Authorization: `Bearer ${token}` }
            })
            .then(res => res.data)
            .catch(error => {
                console.error("Error fetching poll results:", error.response?.data?.message || error.message);
                throw error;
            });
    },

    generatePollWithAI(message) {
        const token = localStorage.getItem("authToken");
        if (!token) throw new Error("No authentication token found.");
        return apiClient
            .post("/ai/generate-poll", { message }, {
                headers: { Authorization: `Bearer ${token}` }
            })
            .then(res => res.data)
            .catch(error => {
                console.error("Error generating poll with AI:", error.response?.data?.message || error.message);
                throw error;
            });
    },

    async getStudentPolls() {
        try {
            const [polls, userClasses] = await Promise.all([this.getAllPolls(), this.getUserClasses()]);

            return polls.filter(poll => {
                const pollIsVisibleToClassMembers = userClasses.some(classInfo =>
                    classInfo.id === poll.classId
                );

                return (
                    poll.status !== 'Closed' &&
                    (poll.visibility === 'All Participants' || pollIsVisibleToClassMembers)
                );
            });
        } catch (error) {
            console.error("Error filtering student polls:", error);
            throw error;
        }
    },
};
