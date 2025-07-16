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

    // Get polls created by a specific user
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

    // Add a new poll created by the current user
    async addPoll(pollData) {
        const storedUser = JSON.parse(localStorage.getItem("user"));
        const token = localStorage.getItem("authToken");

        if (!storedUser?.email || !token) {
            throw new Error("Missing user or token");
        }

        const payload = {
            ...pollData,
            createdBy: storedUser.email
        };

        return apiClient.post("/polls", payload, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        }).then(res => {
            console.log("Poll created successfully:", res.data);
            return res.data;
        }).catch(error => {
            console.error("Error creating poll:", error.response?.data?.message || error.message);
            throw error;
        });
    },

    // Update an existing poll
    updatePoll(pollId, updatedData) {
        const token = localStorage.getItem("authToken");
        if (!token) throw new Error("No authentication token found.");

        return apiClient.put(`/polls/${pollId}`, updatedData, {
            headers: { Authorization: `Bearer ${token}` }
        }).then(res => {
            console.log("Poll updated:", res.data);
            return res.data;
        }).catch(error => {
            console.error("Error updating poll:", error.response?.data?.message || error.message);
            throw error;
        });
    },

    // Delete a poll
    deletePoll(pollId) {
        const token = localStorage.getItem("authToken");
        if (!token) throw new Error("No authentication token found.");

        return apiClient.delete(`/polls/${pollId}`, {
            headers: { Authorization: `Bearer ${token}` }
        }).then(() => {
            console.log("Poll deleted successfully");
        }).catch(error => {
            console.error("Error deleting poll:", error.response?.data?.message || error.message);
            throw error;
        });
    },

    // Archive a poll (soft-delete or update status to 'Closed')
    archivePoll(pollId) {
        const token = localStorage.getItem("authToken");
        if (!token) throw new Error("No authentication token found.");

        return apiClient.patch(`/polls/${pollId}/archive`, {}, {
            headers: { Authorization: `Bearer ${token}` }
        }).then(res => {
            console.log("Poll archived:", res.data);
            return res.data;
        }).catch(error => {
            console.error("Error archiving poll:", error.response?.data?.message || error.message);
            throw error;
        });
    }
};
