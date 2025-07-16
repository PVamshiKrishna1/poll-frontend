<template>
  <v-container>
    <v-row class="mb-4 justify-space-between">
      <v-col>
        <h1 class="text-h5 font-weight-bold">Poll Dashboard</h1>
      </v-col>
      <v-col cols="auto">
        <v-btn color="primary" @click="openDialog">+ Create New Poll</v-btn>
      </v-col>
    </v-row>

    <!-- Active Polls -->
    <v-sheet class="section-block mb-8">
      <h2 class="mb-4">Active Polls</h2>
      <v-row>
        <v-col v-for="(poll, i) in activePolls" :key="poll.id" cols="12" md="6">
          <v-card class="poll-card">
            <v-card-title>{{ poll.title }}</v-card-title>
            <v-card-text>
              <p>{{ poll.description }}</p>
              <p><strong>Publish to Class:</strong> {{ poll.visibility }}</p>
              <p><strong>Start:</strong> {{ formatDateTime(poll.startDateTime) }}</p>
              <p><strong>Time per Question:</strong> {{ poll.timePerQuestion }}s</p>
              <p><strong>Password:</strong> {{ poll.password || 'None' }}</p>
            </v-card-text>
            <v-card-actions>
              <v-btn small @click="editPoll(poll, i)">Edit</v-btn>
              <v-btn small color="red" @click="deletePoll(poll.id, i)">Delete</v-btn>
              <v-btn small color="grey" @click="archivePoll(poll.id, i)">Archive</v-btn>
            </v-card-actions>
          </v-card>
        </v-col>
      </v-row>
    </v-sheet>

    <!-- Archived Polls -->
    <v-sheet class="section-block">
      <h2 class="mb-4">Archived Polls</h2>
      <v-row>
        <v-col v-for="(poll, i) in archivedPolls" :key="poll.id" cols="12" md="6">
          <v-card class="poll-card">
            <v-card-title>{{ poll.title }}</v-card-title>
            <v-card-text>
              <p>{{ poll.description }}</p>
              <p><strong>Status:</strong> Closed</p>
            </v-card-text>
          </v-card>
        </v-col>
      </v-row>
    </v-sheet>

    <!-- Create/Edit Dialog -->
    <v-dialog v-model="dialog" fullscreen scrollable transition="dialog-bottom-transition">
      <v-card>
        <v-card-title class="font-weight-bold">{{ editIndex >= 0 ? 'Edit Poll' : 'Create Poll' }}</v-card-title>
        <v-card-text>
          <v-text-field v-model="currentPoll.title" label="Poll Title" required></v-text-field>
          <v-textarea v-model="currentPoll.description" label="Description" rows="2"></v-textarea>

          <v-select
            v-model="currentPoll.visibility"
            label="Publish to Class"
            :items="['All Participants', 'CS101', 'BIO202']"
          ></v-select>

          <v-text-field v-model="currentPoll.password" label="Password (Optional)" type="password" placeholder="e.g., funplay12"></v-text-field>

          <v-row>
            <v-col cols="6">
              <v-text-field v-model="currentPoll.startDate" label="Start Date" type="date"></v-text-field>
            </v-col>
            <v-col cols="6">
              <v-text-field v-model="currentPoll.startTime" label="Start Time" type="time"></v-text-field>
            </v-col>
          </v-row>

          <v-text-field v-model.number="currentPoll.timePerQuestion" label="Time per Question (in seconds)" type="number"></v-text-field>
          <v-switch v-model="currentPoll.anonymous" label="Anonymous Responses"></v-switch>

          <v-divider class="my-4"></v-divider>
          <h3>Add Questions</h3>
          <v-text-field v-model="newQuestion.text" label="Question Text"></v-text-field>
          <v-select v-model="newQuestion.type" :items="['Multiple Choice', 'True/False']" label="Question Type"></v-select>

          <v-text-field
            v-if="newQuestion.type === 'Multiple Choice'"
            v-model="newOption"
            label="Add Option"
            @keyup.enter="addOption"
          >
            <template v-slot:append>
              <v-btn icon @click="addOption"><v-icon>mdi-plus</v-icon></v-btn>
            </template>
          </v-text-field>

          <div v-if="newQuestion.options && newQuestion.options.length">
            <v-chip
              v-for="(option, i) in newQuestion.options"
              :key="i"
              closable
              @click:close="removeOption(i)"
              class="ma-1"
            >
              {{ String.fromCharCode(65 + i) }}. {{ option }}
            </v-chip>
          </div>

          <v-btn class="mt-2" @click="addQuestion" :disabled="!newQuestion.text || !newQuestion.type">Add Question</v-btn>

          <div v-if="currentPoll.questions.length > 0" class="mt-4">
            <h4>Questions:</h4>
            <div v-for="(q, i) in currentPoll.questions" :key="i" class="question-item">
              <strong>{{ i + 1 }}. {{ q.text }} ({{ q.type }})</strong>
              <v-btn icon small @click="removeQuestion(i)"><v-icon small color="red">mdi-delete</v-icon></v-btn>
              <div v-if="q.options?.length">
                <div v-for="(opt, j) in q.options" :key="j"> {{ String.fromCharCode(65 + j) }}. {{ opt }}</div>
              </div>
            </div>
          </div>
        </v-card-text>

        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn @click="closeDialog">Cancel</v-btn>
          <v-btn 
            color="primary" 
            @click="savePoll" 
            :disabled="!currentPoll.title || currentPoll.questions.length === 0 || saving"
            :loading="saving"
          >
            {{ editIndex >= 0 ? 'Update' : 'Create' }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Loading indicator -->
    <v-overlay :value="loading">
      <v-progress-circular indeterminate size="64"></v-progress-circular>
    </v-overlay>

    <!-- Error snackbar -->
    <v-snackbar v-model="errorSnackbar" color="error" timeout="5000">
      {{ errorMessage }}
      <template v-slot:action="{ attrs }">
        <v-btn text v-bind="attrs" @click="errorSnackbar = false">Close</v-btn>
      </template>
    </v-snackbar>

    <!-- Success snackbar -->
    <v-snackbar v-model="successSnackbar" color="success" timeout="3000">
      {{ successMessage }}
      <template v-slot:action="{ attrs }">
        <v-btn text v-bind="attrs" @click="successSnackbar = false">Close</v-btn>
      </template>
    </v-snackbar>
  </v-container>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import pollService from '../services/PollServices'; // Import your existing service

// Reactive state
const polls = ref([]);
const dialog = ref(false);
const editIndex = ref(-1);
const loading = ref(false);
const saving = ref(false);
const errorSnackbar = ref(false);
const successSnackbar = ref(false);
const errorMessage = ref('');
const successMessage = ref('');

// Form data
const currentPoll = ref({
  title: '',
  description: '',
  visibility: 'All Participants',
  password: '',
  startDate: '',
  startTime: '',
  timePerQuestion: 30,
  anonymous: false,
  questions: []
});

const newQuestion = ref({
  text: '',
  type: '',
  options: []
});

const newOption = ref('');

// Utility functions
const showError = (message) => {
  errorMessage.value = message;
  errorSnackbar.value = true;
};

const showSuccess = (message) => {
  successMessage.value = message;
  successSnackbar.value = true;
};

// Load polls from database
const loadPolls = async () => {
  loading.value = true;
  try {
    const storedUser = JSON.parse(localStorage.getItem("user"));
    if (!storedUser?.email) {
      throw new Error("User email not found in localStorage");
    }
    
    const response = await pollService.getPollsByUser(storedUser.email);
    polls.value = response.data; 
  } catch (error) {
    console.error('Error loading polls:', error);
    showError('Failed to load polls. Please try again.');
  } finally {
    loading.value = false;
  }
};

// Dialog functions
const openDialog = () => {
  resetForm();
  dialog.value = true;
};

const closeDialog = () => {
  dialog.value = false;
  resetForm();
};

// Save poll to database
const savePoll = async () => {
  saving.value = true;
  try {
    const startDateTime = currentPoll.value.startDate + ' ' + currentPoll.value.startTime;
    const pollToSave = {
      ...currentPoll.value,
      startDateTime,
      status: 'Active'
      // createdBy is automatically added in your service
    };

    if (editIndex.value >= 0) {
      // Update existing poll
      const pollId = polls.value[editIndex.value].id;
      const updatedPoll = await pollService.updatePoll(pollId, pollToSave);
      polls.value[editIndex.value] = updatedPoll;
      showSuccess('Poll updated successfully!');
    } else {
      // Create new poll
      const savedPoll = await pollService.addPoll(pollToSave);
      polls.value.push(savedPoll);
      showSuccess('Poll created successfully!');
    }
    
    closeDialog();
  } catch (error) {
    console.error('Error saving poll:', error);
    showError(error.message || 'Failed to save poll. Please try again.');
  } finally {
    saving.value = false;
  }
};

// Edit poll
const editPoll = (poll, index) => {
  editIndex.value = index;
  currentPoll.value = JSON.parse(JSON.stringify(poll));
  dialog.value = true;
};

// Delete poll
const deletePoll = async (pollId, index) => {
  try {
    await pollService.deletePoll(pollId);
    polls.value.splice(index, 1);
    showSuccess('Poll deleted successfully!');
  } catch (error) {
    console.error('Error deleting poll:', error);
    showError(error.message || 'Failed to delete poll. Please try again.');
  }
};

// Archive poll
const archivePoll = async (pollId, index) => {
  try {
    const archivedPoll = await pollService.archivePoll(pollId);
    polls.value[index] = archivedPoll; // Update with the response from backend
    showSuccess('Poll archived successfully!');
  } catch (error) {
    console.error('Error archiving poll:', error);
    showError(error.message || 'Failed to archive poll. Please try again.');
  }
};

// Question management
const addOption = () => {
  if (newOption.value.trim()) {
    newQuestion.value.options.push(newOption.value.trim());
    newOption.value = '';
  }
};

const removeOption = (i) => {
  newQuestion.value.options.splice(i, 1);
};

const addQuestion = () => {
  currentPoll.value.questions.push({
    text: newQuestion.value.text,
    type: newQuestion.value.type,
    options: newQuestion.value.type === 'Multiple Choice' ? [...newQuestion.value.options] : []
  });
  newQuestion.value = { text: '', type: '', options: [] };
  newOption.value = '';
};

const removeQuestion = (i) => {
  currentPoll.value.questions.splice(i, 1);
};

// Reset form
const resetForm = () => {
  currentPoll.value = {
    title: '',
    description: '',
    visibility: 'All Participants',
    password: '',
    startDate: '',
    startTime: '',
    timePerQuestion: 30,
    anonymous: false,
    questions: []
  };
  newQuestion.value = { text: '', type: '', options: [] };
  newOption.value = '';
  editIndex.value = -1;
};

// Utility functions
const formatDateTime = (dt) => new Date(dt).toLocaleString();

// Computed properties
const activePolls = computed(() => polls.value.filter(p => p.status !== 'Closed'));
const archivedPolls = computed(() => polls.value.filter(p => p.status === 'Closed'));

// Initialize component
onMounted(() => {
  loadPolls();
});
</script>


<style scoped>
.poll-card {
  border: 1px solid #e0e0e0;
  border-radius: 12px;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.05);
  transition: box-shadow 0.3s ease;
}
.poll-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.section-block {
  background-color: #b5d2f7;
  padding: 24px;
  border-radius: 12px;
  margin-bottom: 132px;
}

.question-item {
  background-color: #f9f9f9;
  border-left: 4px solid #1976d2;
  padding: 10px 14px;
  margin-bottom: 10px;
  border-radius: 6px;
}

.v-card-title {
  font-size: 1.2rem;
  font-weight: 600;
  color: #2c3e50;
}

.v-card-text p {
  margin-bottom: 6px;
  font-size: 0.95rem;
  color: #555;
}

h2 {
  font-size: 1.4rem;
  font-weight: bold;
  color: #37474f;
}

h3, h4 {
  margin-top: 12px;
  font-weight: 500;
  color: #444;
}

.v-chip {
  font-size: 0.85rem;
  background-color: #e3f2fd;
  color: #0d47a1;
}

.v-btn {
  text-transform: none;
}

.v-btn[color="red"] {
  background-color: #e53935 !important;
  color: white !important;
}

.v-btn[color="grey"] {
  background-color: #757575 !important;
  color: white !important;
}
</style>
