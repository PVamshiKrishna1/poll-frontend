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
              <v-btn small color="green" @click="viewResults(poll)">View Results</v-btn>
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
            <v-card-actions>
              <v-btn small color="green" @click="viewResults(poll)">View Results</v-btn>
            </v-card-actions>
          </v-card>
        </v-col>
      </v-row>
    </v-sheet>

    <!-- Results Dialog -->
    <v-dialog v-model="resultsDialog" max-width="1200px" scrollable>
      <v-card>
        <v-card-title class="font-weight-bold">
          Results for: {{ selectedPoll?.title }}
        </v-card-title>
        <v-card-text>
          <div v-if="loadingResults">
            <v-progress-circular indeterminate color="primary"></v-progress-circular>
            <span class="ml-2">Loading results...</span>
          </div>
          <div v-else-if="pollResults">
            <div class="mb-4">
              <strong>Total Responses: {{ pollResults.totalResponses || 0 }}</strong>
            </div>
            <div v-for="(question, qIndex) in pollResults.questions" :key="qIndex" class="question-result mb-6">
              <h3 class="mb-3">{{ qIndex + 1 }}. {{ question.text }}</h3>
              
              <!-- Response counts -->
              <div class="mb-4">
                <div v-for="(option, oIndex) in question.options" :key="oIndex" class="option-result mb-2">
                  <div class="d-flex justify-space-between align-center">
                    <span><strong>{{ String.fromCharCode(65 + oIndex) }}. {{ option.text }}</strong></span>
                    <span class="font-weight-bold">{{ option.count }} responses</span>
                  </div>
                  <!-- Simple progress bar -->
                  <v-progress-linear
                    :value="(option.count / Math.max(question.totalResponses, 1)) * 100"
                    :color="getBarColor(oIndex)"
                    height="20"
                    class="mt-1"
                  >
                    <template v-slot:default>
                      <strong>{{ Math.round((option.count / Math.max(question.totalResponses, 1)) * 100) }}%</strong>
                    </template>
                  </v-progress-linear>
                </div>
              </div>

             
            </div>
          </div>
          <div v-else>
            <p>No results available for this poll.</p>
          </div>
        </v-card-text>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn @click="closeResultsDialog">Close</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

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

          <div v-if="currentPoll.questions && currentPoll.questions.length > 0" class="mt-4">
            <h4>Questions:</h4>
            <div v-for="(q, i) in currentPoll.questions" :key="i" class="question-item">
              <strong>{{ i + 1 }}. {{ q.text }} ({{ q.type }})</strong>
              <v-btn icon small @click="removeQuestion(i)"><v-icon small color="red">mdi-delete</v-icon></v-btn>
              <div v-if="q.options && q.options.length">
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
            :disabled="!currentPoll.title || !currentPoll.questions || currentPoll.questions.length === 0 || saving"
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
import { ref, computed, onMounted, nextTick } from 'vue'
import pollService from '../services/PollServices'

const polls = ref([])
const dialog = ref(false)
const editIndex = ref(-1)
const loading = ref(false)
const saving = ref(false)
const errorSnackbar = ref(false)
const successSnackbar = ref(false)
const errorMessage = ref('')
const successMessage = ref('')
const resultsDialog = ref(false)
const selectedPoll = ref(null)
const pollResults = ref(null)
const loadingResults = ref(false)
const refreshInterval = ref(null)

// the shape must match your backend payload
const currentPoll = ref({
  title: '',
  description: '',
  visibility: 'All Participants',
  password: '',
  startDateTime: '',      
  timePerQuestion: 30,
  anonymous: false,
  questions: []          
})

const newQuestion = ref({ text: '', type: '', options: [] })
const newOption = ref('')

function showError(msg) {
  errorMessage.value = msg
  errorSnackbar.value = true
}

function showSuccess(msg) {
  successMessage.value = msg
  successSnackbar.value = true
}

async function loadPolls() {
  loading.value = true
  try {
    const user = JSON.parse(localStorage.getItem('user'))
    const res = await pollService.getPollsByUser(user.email)
    polls.value = res
  } catch (err) {
    showError('Failed to load polls')
  } finally {
    loading.value = false
  }
}

function openDialog(poll = null, idx = -1) {
  if (poll) {
    editIndex.value = idx
    currentPoll.value = JSON.parse(JSON.stringify(poll))
  } else {
    editIndex.value = -1
    Object.assign(currentPoll.value, {
      title: '',
      description: '',
      visibility: 'All Participants',
      password: '',
      startDateTime: '',
      timePerQuestion: 30,
      anonymous: false,
      questions: []
    })
  }
  dialog.value = true
}

async function savePoll() {
  console.log("Save button clicked");
  if (!currentPoll.value.title || !currentPoll.value.questions.length) {
    return showError('Title and at least one question required');
  }

  saving.value = true;
  try {
    let saved;
    if (editIndex.value >= 0) {
      const id = polls.value[editIndex.value].id;
      saved = await pollService.updatePoll(id, currentPoll.value);
      showSuccess('Poll updated');
    } else {
      saved = await pollService.addPoll(currentPoll.value);
      showSuccess('Poll created');
    }

    await loadPolls();
    dialog.value = false;

  } catch (err) {
    showError(err.response?.data?.message || err.message || 'Save failed');
  } finally {
    saving.value = false;
  }
}

async function deletePoll(id) {
  if (!confirm('Delete this poll?')) return
  try {
    await pollService.deletePoll(id)
    showSuccess('Poll deleted')
    await loadPolls()
  } catch {
    showError('Delete failed')
  }
}

async function archivePoll(id) {
  if (!confirm('Archive this poll?')) return
  try {
    await pollService.archivePoll(id)
    showSuccess('Poll archived')
    await loadPolls()
  } catch {
    showError('Archive failed')
  }
}

async function editPoll(poll, idx) {
  editIndex.value = idx;  
  currentPoll.value = { ...poll }; 
  dialog.value = true;  
}

async function closeDialog() {
  dialog.value = false; 
  editIndex.value = -1; 
  Object.assign(currentPoll.value, {
    title: '',
    description: '',
    visibility: 'All Participants',
    password: '',
    startDateTime: '',
    timePerQuestion: 30,
    anonymous: false,
    questions: []
  });
}

function deepEqual(a, b) {
  return JSON.stringify(a) === JSON.stringify(b)
}

async function viewResults(poll) {
  selectedPoll.value = poll
  resultsDialog.value = true
  loadingResults.value = true
  startAutoRefresh()
  try {
    const results = await pollService.getPollResults(poll.id)
    console.log('Raw results from API:', results)
    
    if (!results || !results.questionResults || !Array.isArray(results.questionResults)) {
      console.error('Unexpected structure of results:', results)
      throw new Error('No valid questionResults found')
    }
    
    const totalResponses = results.totalResponses || 
      (results.questionResults.length > 0 ? results.questionResults[0].totalResponses : 0)
    
    pollResults.value = {
      totalResponses: totalResponses,
      questions: results.questionResults.map(question => {
        const options = question.options || question.results || []
        
        return {
          text: question.text || question.questionText || '',
          totalResponses: question.totalResponses || 0,
          options: Array.isArray(options) ? options.map(option => ({
            text: option.text || option.optionText || option.answer || '',
            count: option.count || option.responseCount || 0
          })) : []
        }
      })
    }

    console.log('Processed results:', pollResults.value)
    
    // Wait for DOM to update then create charts
   
    
  } catch (err) {
    showError('Failed to load poll results')
    console.error('Error loading results:', err)
    pollResults.value = null
  } finally {
    loadingResults.value = false
  }
}

async function fetchResults() {
  if (!selectedPoll.value) return

  try {
    const results = await pollService.getPollResults(selectedPoll.value.id)

    const totalResponses = results.totalResponses || 
      (results.questionResults.length > 0 ? results.questionResults[0].totalResponses : 0)

    const newPollData = {
      totalResponses,
      questions: results.questionResults.map(question => {
        const options = question.options || question.results || []
        return {
          text: question.text || question.questionText || '',
          totalResponses: question.totalResponses || 0,
          options: Array.isArray(options) ? options.map(option => ({
            text: option.text || option.optionText || option.answer || '',
            count: option.count || option.responseCount || 0
          })) : []
        }
      })
    }

    
    if (!deepEqual(pollResults.value, newPollData)) {
      pollResults.value = newPollData
    }

  } catch (err) {
    console.error('Failed to refresh poll results:', err)
    showError('Failed to refresh poll results')
  }
}

function startAutoRefresh() {
  fetchResults(true)
  stopAutoRefresh()
  refreshInterval.value = setInterval(() => fetchResults(false), 1000)
}


function stopAutoRefresh() {
  if (refreshInterval.value) {
    clearInterval(refreshInterval.value)
    refreshInterval.value = null
  }
}

function closeResultsDialog() {
  stopAutoRefresh()
  resultsDialog.value = false
  selectedPoll.value = null
  pollResults.value = null
}

function getBarColor(index) {
  const colors = [
    '#1976d2', '#388e3c', '#f57c00', '#d32f2f', '#7b1fa2', '#0288d1'
  ]
  return colors[index % colors.length]
}

function addOption() {
  if (newOption.value.trim()) {
    newQuestion.value.options.push(newOption.value.trim())
    newOption.value = ''
  }
}

function removeOption(i) {
  newQuestion.value.options.splice(i, 1)
}

function addQuestion() {
  if (!currentPoll.value.questions) {
    currentPoll.value.questions = [];
  }
  if (newQuestion.value.text && newQuestion.value.type) {
    currentPoll.value.questions.push({
      text: newQuestion.value.text,
      type: newQuestion.value.type,
      options: [...newQuestion.value.options] 
    });
    newQuestion.value = { text: '', type: '', options: [] };
  } else {
    showError('Question text and type are required');
  }
}

function removeQuestion(i) {
  currentPoll.value.questions.splice(i, 1)
}

function formatDateTime(dateTime) {
  if (!dateTime) return "N/A";
  return new Date(dateTime).toLocaleString();
}

const activePolls = computed(() => polls.value.filter(p => p.status !== 'Closed'))
const archivedPolls = computed(() => polls.value.filter(p => p.status === 'Closed'))

onMounted(loadPolls)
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

.question-result {
  background-color: #f8f9fa;
  padding: 20px;
  border-radius: 8px;
  border: 1px solid #e9ecef;
}

.option-result {
  background-color: white;
  padding: 12px;
  border-radius: 6px;
  border: 1px solid #dee2e6;
}

.chart-container {
  background-color: white;
  padding: 15px;
  border-radius: 8px;
  border: 1px solid #e9ecef;
  margin-top: 15px;
  height: 400px;
  width: 100%;
}

.chart-container canvas {
  max-width: 100%;
  height: 100% !important;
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

.v-btn[color="green"] {
  background-color: #4caf50 !important;
  color: white !important;
}
</style>