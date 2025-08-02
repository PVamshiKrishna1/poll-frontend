import apiClient from "./services";

export default {
    // Get all classes for the current instructor
    getClasses() {
        const token = localStorage.getItem("authToken");
        if (!token) throw new Error("No authentication token found.");

        return apiClient
            .get("/classes/instructor", {
                headers: { Authorization: `Bearer ${token}` }
            })
            .then(res => res.data)
            .catch(error => {
                console.error("Error fetching classes:", error.response?.data?.message || error.message);
                throw error;
            });
    },

    // Get a specific class by ID with its members
    getClassById(classId) {
        const token = localStorage.getItem("authToken");
        if (!token) throw new Error("No authentication token found.");

        return apiClient
            .get(`/classes/${classId}`, {
                headers: { Authorization: `Bearer ${token}` }
            })
            .then(res => res.data)
            .catch(error => {
                console.error("Error fetching class details:", error.response?.data?.message || error.message);
                throw error;
            });
    },

    // Creates a new class
    createClass(className) {
        const token = localStorage.getItem("authToken");
        if (!token) throw new Error("No authentication token found.");

        return apiClient
            .post("/classes", { name: className }, {
                headers: { Authorization: `Bearer ${token}` }
            })
            .then(res => res.data)
            .catch(error => {
                console.error("Error creating class:", error.response?.data?.message || error.message);
                throw error;
            });
    },

    // Updates an existing class
    updateClass(classId, newName) {
        const token = localStorage.getItem("authToken");
        if (!token) throw new Error("No authentication token found.");

        return apiClient
            .put(`/classes/${classId}`, { name: newName }, {
                headers: { Authorization: `Bearer ${token}` }
            })
            .then(res => res.data)
            .catch(error => {
                console.error("Error updating class:", error.response?.data?.message || error.message);
                throw error;
            });
    },

    // Deletes a class and its associated members
    deleteClass(classId) {
        const token = localStorage.getItem("authToken");
        if (!token) throw new Error("No authentication token found.");

        return apiClient
            .delete(`/classes/${classId}`, {
                headers: { Authorization: `Bearer ${token}` }
            })
            .catch(error => {
                console.error("Error deleting class:", error.response?.data?.message || error.message);
                throw error;
            });
    },

    // Adds a user (as a student) to a specific class by email
    addStudentToClass(classId, studentEmail) {
        const token = localStorage.getItem("authToken");
        if (!token) throw new Error("No authentication token found.");

        return apiClient
            .post(`/classes/${classId}/members`, { email: studentEmail }, {
                headers: { Authorization: `Bearer ${token}` }
            })
            .then(res => res.data)
            .catch(error => {
                console.error("Error adding student to class:", error.response?.data?.message || error.message);
                throw error;
            });
    },

    // Get all available students (not in any specific class)
    getAvailableStudents(excludeClassId = null) {
        const token = localStorage.getItem("authToken");
        if (!token) throw new Error("No authentication token found.");

        let url = "/classes/available-students";
        if (excludeClassId) {
            url += `?excludeClassId=${excludeClassId}`;
        }

        return apiClient
            .get(url, {
                headers: { Authorization: `Bearer ${token}` }
            })
            .then(res => res.data)
            .catch(error => {
                console.error("Error fetching available students:", error.response?.data?.message || error.message);
                throw error;
            });
    },
};