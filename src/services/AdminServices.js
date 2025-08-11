import apiClient from "./services";

export default {
  fetchDashboardStats() {
    const token = localStorage.getItem("authToken");
    if (!token) return Promise.reject(new Error("No authentication token found."));

    return apiClient
      .get("/admin/user-stats", {
        headers: { Authorization: `Bearer ${token}` }
      })
      .then(res => {
        return {
          studentCount: res.data.studentCount || 0,
          instructorCount: res.data.instructorCount || 0
        };
      })
      .catch(error => {
        throw new Error(`Failed to load dashboard statistics: ${error.response?.data?.message || error.message}`);
      });
  },

  fetchUsersByRole(role) {
    if (!role || !['Student', 'Instructor'].includes(role)) {
      return Promise.reject(new Error('Invalid role. Must be "Student" or "Instructor"'));
    }
    const token = localStorage.getItem("authToken");
    if (!token) return Promise.reject(new Error("No authentication token found."));

    return apiClient
      .get(`/admin/users/${role}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      .then(res => Array.isArray(res.data) ? res.data : [])
      .catch(error => {
        throw new Error(`Failed to load ${role.toLowerCase()} users: ${error.response?.data?.message || error.message}`);
      });
  },

  getStudents() {
    return this.fetchUsersByRole('Student');
  },

  getInstructors() {
    return this.fetchUsersByRole('Instructor');
  },

  getAllUsers() {
    // This method calls getStudents and getInstructors, which now include token.
    return Promise.all([
      this.getStudents(),
      this.getInstructors()
    ])
      .then(([students, instructors]) => ({
        students,
        instructors,
        total: students.length + instructors.length
      }))
      .catch(error => {
        throw error;
      });
  },

  getUserById(userId) {
    if (!userId) {
      return Promise.reject(new Error('User ID is required'));
    }

    const token = localStorage.getItem("authToken");
    if (!token) throw new Error("No authentication token found.");

    return apiClient
      .get(`/users/${userId}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      .then(res => res.data)
      .catch(error => {
        throw new Error(`Failed to load user details: ${error.response?.data?.message || error.message}`);
      });
  },

  updateUser(userId, userData) {
    if (!userId) {
      return Promise.reject(new Error('User ID is required'));
    }

    if (!userData || typeof userData !== 'object') {
      return Promise.reject(new Error('Valid user data is required'));
    }

    const token = localStorage.getItem("authToken");
    if (!token) throw new Error("No authentication token found.");

    return apiClient
      .put(`/admin/users/${userId}`, userData, {
        headers: { Authorization: `Bearer ${token}` }
      })
      .then(res => res.data)
      .catch(error => {
        throw new Error(`Failed to update user: ${error.response?.data?.message || error.message}`);
      });
  },

  deleteUser(userId) {
    if (!userId) {
      return Promise.reject(new Error('User ID is required'));
    }

    const token = localStorage.getItem("authToken");
    if (!token) throw new Error("No authentication token found.");

    return apiClient
      .delete(`/admin/users/${userId}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      .then(res => res.data)
      .catch(error => {
        throw new Error(`Failed to delete user: ${error.response?.data?.message || error.message}`);
      });
  },

  getAllPolls() {
    const token = localStorage.getItem("authToken");
    if (!token) throw new Error("No authentication token found.");

    return apiClient
      .get("/polls", {
        headers: { Authorization: `Bearer ${token}` }
      })
      .then(res => res.data)
      .catch(error => {
        throw new Error(`Failed to load polls: ${error.response?.data?.message || error.message}`);
      });
  },

  updatePoll(pollId, pollData) {
    if (!pollId) {
      return Promise.reject(new Error('Poll ID is required'));
    }

    const token = localStorage.getItem("authToken");
    if (!token) throw new Error("No authentication token found.");

    return apiClient
      .put(`/polls/${pollId}`, pollData, {
        headers: { Authorization: `Bearer ${token}` }
      })
      .then(res => res.data)
      .catch(error => {
        throw new Error(`Failed to update poll: ${error.response?.data?.message || error.message}`);
      });
  },

  deletePoll(pollId) {
    if (!pollId) {
      return Promise.reject(new Error('Poll ID is required'));
    }

    const token = localStorage.getItem("authToken");
    if (!token) throw new Error("No authentication token found.");

    return apiClient
      .delete(`/polls/${pollId}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      .catch(error => {
        throw new Error(`Failed to delete poll: ${error.response?.data?.message || error.message}`);
      });
  },

  getPollsByUser(userEmail) {
    if (!userEmail) {
      return Promise.reject(new Error('User email is required'));
    }

    const token = localStorage.getItem("authToken");
    if (!token) throw new Error("No authentication token found.");

    return apiClient
      .get(`/user/polls/${userEmail}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      .then(res => res.data)
      .catch(error => {
        throw new Error(`Failed to load polls for user: ${error.response?.data?.message || error.message}`);
      });
  },

  getPollResults(pollId) {
    if (!pollId) {
      return Promise.reject(new Error('Poll ID is required'));
    }

    const token = localStorage.getItem("authToken");
    if (!token) throw new Error("No authentication token found.");

    return apiClient
      .get(`/polls/${pollId}/results`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      .then(res => res.data)
      .catch(error => {
        throw new Error(`Failed to load poll results: ${error.response?.data?.message || error.message}`);
      });
  },

  getAllClasses(includeArchived = false) {
    const token = localStorage.getItem("authToken");
    if (!token) throw new Error("No authentication token found.");

    const params = includeArchived ? '?includeArchived=true' : '';
    return apiClient
      .get(`/admin/classes${params}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      .then(res => res.data)
      .catch(error => {
        throw new Error(`Failed to load classes: ${error.response?.data?.message || error.message}`);
      });
  },

  getArchivedClasses() {
    const token = localStorage.getItem("authToken");
    if (!token) throw new Error("No authentication token found.");

    return apiClient
      .get("/admin/classes/archived", {
        headers: { Authorization: `Bearer ${token}` }
      })
      .then(res => res.data)
      .catch(error => {
        throw new Error(`Failed to load archived classes: ${error.response?.data?.message || error.message}`);
      });
  },

  updateClass(classId, classData) {
    if (!classId) {
      return Promise.reject(new Error('Class ID is required'));
    }

    const token = localStorage.getItem("authToken");
    if (!token) throw new Error("No authentication token found.");

    return apiClient
      .put(`/admin/classes/${classId}`, classData, {
        headers: { Authorization: `Bearer ${token}` }
      })
      .then(res => res.data)
      .catch(error => {
        throw new Error(`Failed to update class: ${error.response?.data?.message || error.message}`);
      });
  },

  deleteClass(classId) {
    if (!classId) {
      return Promise.reject(new Error('Class ID is required'));
    }

    const token = localStorage.getItem("authToken");
    if (!token) throw new Error("No authentication token found.");

    return apiClient
      .delete(`/admin/classes/${classId}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      .catch(error => {
        throw new Error(`Failed to delete class: ${error.response?.data?.message || error.message}`);
      });
  },

  getClassById(classId) {
    if (!classId) {
      return Promise.reject(new Error('Class ID is required'));
    }

    const token = localStorage.getItem("authToken");
    if (!token) throw new Error("No authentication token found.");

    return apiClient
      .get(`/classes/${classId}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      .then(res => res.data)
      .catch(error => {
        throw new Error(`Failed to load class details: ${error.response?.data?.message || error.message}`);
      });
  },

  addStudentToClass(classId, studentEmail) {
    if (!classId || !studentEmail) {
      return Promise.reject(new Error('Class ID and student email are required'));
    }

    const token = localStorage.getItem("authToken");
    if (!token) throw new Error("No authentication token found.");

    return apiClient
      .post(`/admin/classes/${classId}/members`, { email: studentEmail }, {
        headers: { Authorization: `Bearer ${token}` }
      })
      .then(res => res.data)
      .catch(error => {
        throw new Error(`Failed to add student to class: ${error.response?.data?.message || error.message}`);
      });
  },

  removeStudentFromClass(classId, userId) {
    if (!classId || !userId) {
      return Promise.reject(new Error('Class ID and user ID are required'));
    }

    const token = localStorage.getItem("authToken");
    if (!token) throw new Error("No authentication token found.");

    return apiClient
      .delete(`/admin/classes/${classId}/members/${userId}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      .catch(error => {
        throw new Error(`Failed to remove student from class: ${error.response?.data?.message || error.message}`);
      });
  },

  removeStudentFromClass(classId, userId) {
    if (!classId || !userId) {
      return Promise.reject(new Error('Class ID and user ID are required'));
    }

    const token = localStorage.getItem("authToken");
    if (!token) throw new Error("No authentication token found.");

    return apiClient
      .delete(`/admin/classes/${classId}/members/${userId}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      .catch(error => {
        throw new Error(`Failed to remove student from class: ${error.response?.data?.message || error.message}`);
      });
  },

  getUserClasses(userId) {
    if (!userId) {
      return Promise.reject(new Error('User ID is required'));
    }

    const token = localStorage.getItem("authToken");
    if (!token) throw new Error("No authentication token found.");

    return apiClient
      .get(`/admin/users/${userId}/classes`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      .then(res => res.data)
      .catch(error => {
        throw new Error(`Failed to load user classes: ${error.response?.data?.message || error.message}`);
      });
  },

  getSystemStats() {
    const token = localStorage.getItem("authToken");
    if (!token) throw new Error("No authentication token found.");

    return apiClient
      .get("/admin/system-stats", {
        headers: { Authorization: `Bearer ${token}` }
      })
      .then(res => res.data)
      .catch(error => {
        throw new Error(`Failed to load system statistics: ${error.response?.data?.message || error.message}`);
      });
  },

  createUser(userData) {
    if (!userData || typeof userData !== 'object') {
      return Promise.reject(new Error('Valid user data is required'));
    }

    const token = localStorage.getItem("authToken");
    if (!token) throw new Error("No authentication token found.");

    return apiClient
      .post("/admin/users", userData, {
        headers: { Authorization: `Bearer ${token}` }
      })
      .then(res => res.data)
      .catch(error => {
        throw new Error(`Failed to create user: ${error.response?.data?.message || error.message}`);
      });
  },

  createClass(classData) {
    if (!classData || typeof classData !== 'object') {
      return Promise.reject(new Error('Valid class data is required'));
    }

    const token = localStorage.getItem("authToken");
    if (!token) throw new Error("No authentication token found.");

    return apiClient
      .post("/admin/classes", classData, {
        headers: { Authorization: `Bearer ${token}` }
      })
      .then(res => res.data)
      .catch(error => {
        throw new Error(`Failed to create class: ${error.response?.data?.message || error.message}`);
      });
  },

  bulkAddStudentsToClass(classId, studentEmails) {
    if (!classId || !Array.isArray(studentEmails)) {
      return Promise.reject(new Error('Class ID and array of student emails are required'));
    }

    const token = localStorage.getItem("authToken");
    if (!token) throw new Error("No authentication token found.");

    return apiClient
      .post(`/admin/classes/${classId}/members/bulk`, { emails: studentEmails }, {
        headers: { Authorization: `Bearer ${token}` }
      })
      .then(res => res.data)
      .catch(error => {
        throw new Error(`Failed to add students to class: ${error.response?.data?.message || error.message}`);
      });
  },

  exportSystemData(format = 'csv') {
    const token = localStorage.getItem("authToken");
    if (!token) throw new Error("No authentication token found.");

    return apiClient
      .get(`/admin/export?format=${format}`, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob'
      })
      .then(res => res.data)
      .catch(error => {
        throw new Error(`Failed to export system data: ${error.response?.data?.message || error.message}`);
      });
  },

  formatDate(dateString) {
    if (!dateString) return 'N/A';
    try {
      return new Date(dateString).toLocaleDateString();
    } catch (error) {
      return 'Invalid Date';
    }
  },

  getSubRoleColor(subRole) {
    if (!subRole) return 'grey';

    const undergradLevels = ['Freshman', 'Sophomore', 'Junior', 'Senior', 'Undergraduate'];
    const gradLevels = ['Graduate', 'PhD', 'Masters'];

    if (undergradLevels.includes(subRole)) {
      return 'blue';
    } else if (gradLevels.includes(subRole)) {
      return 'green';
    }
    return 'grey';
  },

  getTableHeaders(role) {
    const commonHeaders = [
      { title: 'ID', key: 'id' },
      { title: 'First Name', key: 'firstName' },
      { title: 'Last Name', key: 'lastName' },
      { title: 'Email', key: 'email' }
    ];

    if (role === 'Student') {
      return [
        ...commonHeaders,
        { title: 'Student Type', key: 'subRole' },
        { title: 'Created Date', key: 'createdAt' }
      ];
    } else {
      return [
        ...commonHeaders,
        { title: 'Created Date', key: 'createdAt' }
      ];
    }
  },

  isAdmin() {
    const storedUser = localStorage.getItem("user");
    if (!storedUser) return false;

    try {
      const user = JSON.parse(storedUser);
      return user.role === 'Admin' || user.isAdmin === true;
    } catch (error) {
      return false;
    }
  },

  archivePoll(pollId) {
    if (!pollId) {
      return Promise.reject(new Error('Poll ID is required'));
    }

    const token = localStorage.getItem("authToken");
    if (!token) throw new Error("No authentication token found.");

    return apiClient
      .put(`/polls/${pollId}/archive`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      })
      .then(res => res.data)
      .catch(error => {
        throw new Error(`Failed to archive poll: ${error.response?.data?.message || error.message}`);
      });
  },

  suspendUser(userId) {
    if (!userId) {
      return Promise.reject(new Error('User ID is required'));
    }

    const token = localStorage.getItem("authToken");
    if (!token) throw new Error("No authentication token found.");

    return apiClient
      .put(`/admin/users/${userId}/suspend`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      })
      .then(res => res.data)
      .catch(error => {
        throw new Error(`Failed to suspend user: ${error.response?.data?.message || error.message}`);
      });
  },

  getSuspendedUsers() {
    const token = localStorage.getItem("authToken");
    if (!token) throw new Error("No authentication token found.");

    return apiClient
      .get("/admin/users/suspended", {
        headers: { Authorization: `Bearer ${token}` }
      })
      .then(res => Array.isArray(res.data) ? res.data : [])
      .catch(error => {
        throw new Error(`Failed to load suspended users: ${error.response?.data?.message || error.message}`);
      });
  },

  restoreUser(userId) {
    if (!userId) {
      return Promise.reject(new Error('User ID is required'));
    }

    const token = localStorage.getItem("authToken");
    if (!token) throw new Error("No authentication token found.");

    return apiClient
      .put(`/admin/users/${userId}/restore`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      })
      .then(res => res.data)
      .catch(error => {
        throw new Error(`Failed to restore user: ${error.response?.data?.message || error.message}`);
      });
  },

  archiveClass(classId) {
    if (!classId) {
      return Promise.reject(new Error('Class ID is required'));
    }

    const token = localStorage.getItem("authToken");
    if (!token) throw new Error("No authentication token found.");

    return apiClient
      .put(`/admin/classes/${classId}/archive`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      })
      .then(res => res.data)
      .catch(error => {
        throw new Error(`Failed to archive class: ${error.response?.data?.message || error.message}`);
      });
  },

  restoreClass(classId) {
    if (!classId) {
      return Promise.reject(new Error('Class ID is required'));
    }

    const token = localStorage.getItem("authToken");
    if (!token) throw new Error("No authentication token found.");

    return apiClient
      .put(`/admin/classes/${classId}/restore`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      })
      .then(res => res.data)
      .catch(error => {
        throw new Error(`Failed to restore class: ${error.response?.data?.message || error.message}`);
      });
  },

  getUserResponses(userId) {
    if (!userId) {
      return Promise.reject(new Error('User ID is required'));
    }

    const token = localStorage.getItem("authToken");
    if (!token) throw new Error("No authentication token found.");

    return apiClient
      .get(`/admin/users/${userId}/responses`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      .then(res => res.data)
      .catch(error => {
        throw new Error(`Failed to load user responses: ${error.response?.data?.message || error.message}`);
      });
  },

  getCurrentUser() {
    const storedUser = localStorage.getItem("user");
    return storedUser ? JSON.parse(storedUser) : null;
  }
};