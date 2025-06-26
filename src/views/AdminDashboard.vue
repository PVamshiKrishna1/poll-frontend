<template>
  <v-container>
    <h1>Polls Dashboard</h1>
    <Snackbar ref="snackbar" />

    <!-- Statistics Cards -->
    <v-row class="mb-4">
      <v-col cols="6" md="3">
        <v-card class="stats-card">
          <v-card-text class="text-center">
            <div class="stats-number">{{ activePolls }}</div>
            <div class="stats-label">Active Polls</div>
          </v-card-text>
        </v-card>
      </v-col>
      <v-col cols="6" md="3">
        <v-card class="stats-card" elevation="10">
          <v-card-text class="text-center">
            <div class="stats-number">{{ totalResponses }}</div>
            <div class="stats-label">Total Responses</div>
          </v-card-text>
        </v-card>
      </v-col>
      <v-col cols="6" md="3">
        <v-card class="stats-card">
          <v-card-text class="text-center">
            <div class="stats-number">{{ upcomingPolls }}</div>
            <div class="stats-label">Upcoming Polls</div>
          </v-card-text>
        </v-card>
      </v-col>
      <v-col cols="6" md="3">
        <v-card class="stats-card">
          <v-card-text class="text-center">
            <div class="stats-number">{{ finishedPolls }}</div>
            <div class="stats-label">Finished Polls</div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <v-btn class="add-button" color="primary" @click="handleAddPoll">Add Poll</v-btn>
  </v-container>
</template>

<script setup>
import { ref, onMounted } from "vue";
import Snackbar from "../components/Snackbar.vue";

const snackbar = ref(null);

// Poll statistics
const activePolls = ref(12);
const totalResponses = ref(2847);
const upcomingPolls = ref(5);
const finishedPolls = ref(38);

onMounted(() => {
  // You can fetch poll statistics here
  fetchPollStatistics();
});

async function fetchPollStatistics() {
  try {
    // Replace with your actual API calls
    // const response = await PollServices.getStatistics();
    // activePolls.value = response.data.active;
    // totalResponses.value = response.data.totalResponses;
    // upcomingPolls.value = response.data.upcoming;
    // finishedPolls.value = response.data.finished;

    console.log("Fetching poll statistics...");
  } catch (error) {
    console.error("Error fetching poll statistics:", error);
    snackbar.value.showMessage("Failed to load poll statistics.", "error");
  }
}

function handleAddPoll() {
  // Handle add poll action without popup
  console.log("Add poll button clicked");
  snackbar.value.showMessage("Add poll functionality will be implemented here.", "info");
}
</script>

<style scoped>
.stats-card {
  color: rgb(0, 0, 0);
  margin-bottom: 18px;
}

.stats-number {
  font-size: 2rem;
  font-weight: bold;
  line-height: 1;
}

.stats-label {
  font-size: 0.875rem;
  margin-top: 4px;
}

.add-button {
  width: 516px;
  height: 44px;
  padding: 0 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: Mulish;
  font-size: 16px;
  line-height: 26px;
  font-weight: 400;
  color: #FFFFFF !important;
  background: #71B2AB !important;
  opacity: 1;
  border: none !important;
  border-radius: 4px !important;
  margin-bottom: 20px;
  box-shadow: none !important;
}

.add-button:hover {
  color: #FFFFFF !important;
  background: #50958E !important;
  box-shadow: none !important;
}

.add-button:hover:active {
  color: #FFFFFF !important;
  background: #45807B !important;
}

.add-button:disabled {
  opacity: 0.4;
}

/* Override Vuetify default button styles */
.add-button.v-btn {
  text-transform: none;
  letter-spacing: normal;
}

.add-button.v-btn::before {
  display: none;
}
</style>