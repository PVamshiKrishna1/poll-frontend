<template>
  <v-container>
    <h1>Admin Dashboard</h1>
    <Snackbar ref="snackbar" />

    <!-- Stats Cards -->
    <v-row class="mb-4">
      <v-col cols="6" md="3">
        <v-card class="stats-card clickable" @click="showUsers('Student')">
          <v-card-text class="text-center">
            <div class="stats-number">{{ studentCount }}</div>
            <div class="stats-label">Students</div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="6" md="3">
        <v-card class="stats-card clickable" @click="showUsers('Instructor')">
          <v-card-text class="text-center">
            <div class="stats-number">{{ instructorCount }}</div>
            <div class="stats-label">Instructors</div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- User Details Modal -->
    <v-dialog v-model="showDialog" max-width="1000px" persistent>
      <v-card class="modal-card">
        <v-card-title class="modal-header">
          <div class="header-content">
            <v-icon class="mr-2" color="white">
              {{ selectedRole === 'Student' ? 'mdi-school' : 'mdi-account-tie' }}
            </v-icon>
            <span class="modal-title">{{ selectedRole }}s ({{ userList.length }})</span>
          </div>
          <v-btn icon variant="text" @click="showDialog = false">
            <v-icon color="white">mdi-close</v-icon>
          </v-btn>
        </v-card-title>
        
        <v-divider></v-divider>
        
        <v-card-text class="modal-content">
          <v-data-table
            :headers="headers"
            :items="userList"
            :loading="loading"
            class="elevation-1"
            :items-per-page="10"
            :loading-text="'Loading users...'"
            no-data-text="No users found"
          >
            <template v-slot:item.createdAt="{ item }">
              <v-chip size="small" color="grey" variant="outlined">
                {{ formatDate(item.createdAt) }}
              </v-chip>
            </template>
            
            <template v-slot:item.subRole="{ item }">
              <v-chip 
                size="small" 
                :color="getSubRoleColor(item.subRole)"
                variant="tonal"
              >
                {{ item.subRole || 'N/A' }}
              </v-chip>
            </template>
            
            <template v-slot:item.email="{ item }">
              <span class="text-primary">{{ item.email }}</span>
            </template>
          </v-data-table>
        </v-card-text>
      </v-card>
    </v-dialog>
  </v-container>
</template>

<script setup>
import { ref, onMounted } from "vue";
import Snackbar from "../components/Snackbar.vue";

// Refs
const snackbar = ref(null);
const studentCount = ref(0);
const instructorCount = ref(0);
const showDialog = ref(false);
const selectedRole = ref('');
const userList = ref([]);
const loading = ref(false);

// Your backend URL
const BASE_URL = "http://localhost:3201/pollapi";

// Table headers - will be updated based on role
const headers = ref([]);

onMounted(() => {
  fetchDashboardStats();
});

async function fetchDashboardStats() {
  try {
    const response = await fetch(`${BASE_URL}/user-stats`, {
      credentials: "include",
    });
    
    if (!response.ok) {
      throw new Error(`Error: ${response.status}`);
    }

    const data = await response.json();
    studentCount.value = data.studentCount || 0;
    instructorCount.value = data.instructorCount || 0;
  } catch (error) {
    console.error("Error:", error);
    snackbar.value.showMessage("Could not load stats", "error");
  }
}

async function showUsers(role) {
  selectedRole.value = role;
  showDialog.value = true;
  loading.value = true;
  
  // Set headers based on role
  if (role === 'Student') {
    headers.value = [
      { title: 'ID', key: 'id' },
      { title: 'First Name', key: 'firstName' },
      { title: 'Last Name', key: 'lastName' },
      { title: 'Email', key: 'email' },
      { title: 'Student Type', key: 'subRole' },
      { title: 'Created Date', key: 'createdAt' },
    ];
  } else {
    headers.value = [
      { title: 'ID', key: 'id' },
      { title: 'First Name', key: 'firstName' },
      { title: 'Last Name', key: 'lastName' },
      { title: 'Email', key: 'email' },
      { title: 'Created Date', key: 'createdAt' },
    ];
  }
  
  try {
    const response = await fetch(`${BASE_URL}/users/${role}`, {
      credentials: "include",
    });
    
    if (!response.ok) {
      throw new Error(`Error: ${response.status}`);
    }

    const data = await response.json();
    userList.value = data;
  } catch (error) {
    console.error("Error:", error);
    snackbar.value.showMessage("Could not load users", "error");
  } finally {
    loading.value = false;
  }
}

function formatDate(dateString) {
  return new Date(dateString).toLocaleDateString();
}

function getSubRoleColor(subRole) {
  // Two-tone color scheme: blue for undergrad, green for grad
  const undergradLevels = ['Freshman', 'Sophomore', 'Junior', 'Senior', 'Undergraduate'];
  const gradLevels = ['Graduate', 'PhD', 'Masters'];
  
  if (undergradLevels.includes(subRole)) {
    return 'blue';
  } else if (gradLevels.includes(subRole)) {
    return 'green';
  }
  return 'grey';
}
</script>

<style scoped>
.stats-number {
  font-size: 28px;
  font-weight: bold;
}

.stats-label {
  font-size: 14px;
  color: #666;
}

.clickable {
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
}

.clickable:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0,0,0,0.15);
}

.modal-card {
  border-radius: 8px;
  overflow: hidden;
}

.modal-header {
  background-color: #1976d2;
  color: white;
  padding: 20px 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.header-content {
  display: flex;
  align-items: center;
}

.modal-title {
  font-size: 1.4rem;
  font-weight: 500;
}

.modal-content {
  padding: 24px;
  background-color: #f5f5f5;
}

.v-data-table {
  border-radius: 6px;
  overflow: hidden;
  background-color: white;
}

.text-primary {
  color: #1976d2 !important;
  font-weight: 500;
}
</style>