<template>
  <v-app>
    <v-navigation-drawer app temporary v-model="drawer">
      <v-list dense>
        <v-list-item @click="navigateTo('poll-quiz')">
          <v-list-item-icon>
            <v-icon>mdi-poll</v-icon>
          </v-list-item-icon>
          <v-list-item-content>
            <v-list-item-title>Poll/Quiz</v-list-item-title>
          </v-list-item-content>
        </v-list-item>
        <v-list-item @click="navigateTo('class-management')">
          <v-list-item-icon>
            <v-icon>mdi-account-group</v-icon>
          </v-list-item-icon>
          <v-list-item-content>
            <v-list-item-title>Class Management</v-list-item-title>
          </v-list-item-content>
        </v-list-item>
      </v-list>
    </v-navigation-drawer>

    <v-app-bar app color="primary" dark>
      <v-app-bar-nav-icon @click="drawer = !drawer"></v-app-bar-nav-icon>
      <v-toolbar-title class="font-weight-bold">Instructor Dashboard</v-toolbar-title>
      <v-spacer></v-spacer>
    </v-app-bar>

    <v-main>
      <v-container>
        <v-row class="mb-4 justify-space-between" v-if="currentView === 'poll-quiz'">
          <v-col>
            <h1 class="text-h5 font-weight-bold">Poll/Quiz</h1>
          </v-col>
          <v-col cols="auto">
            <v-btn color="primary" @click="showCreationOptions">Create New Poll</v-btn>
          </v-col>
        </v-row>

        <!-- Poll/Quiz Section -->
        <div v-if="currentView === 'poll-quiz'">
          <!-- Creation Options Dialog -->
          <v-dialog v-model="creationOptionsDialog" max-width="500px">
            <v-card>
              <v-card-title class="font-weight-bold text-center">
                How would you like to create your poll?
              </v-card-title>
              <v-card-text class="text-center py-6">
                <v-row>
                  <v-col cols="6">
                    <v-card
                      class="creation-option-card pa-4"
                      outlined
                      hover
                      @click="openAIDialog"
                    >
                      <h3 class="mt-2">Ask AI</h3>
                      <p class="text-caption mt-2">Generate poll from topic</p>
                    </v-card>
                  </v-col>
                  <v-col cols="6">
                    <v-card
                      class="creation-option-card pa-4"
                      outlined
                      hover
                      @click="openManualDialog"
                    >
                      <h3 class="mt-2">Create Manually</h3>
                      <p class="text-caption mt-2">Build step by step</p>
                    </v-card>
                  </v-col>
                </v-row>
              </v-card-text>
              <v-card-actions>
                <v-spacer></v-spacer>
                <v-btn @click="creationOptionsDialog = false">Cancel</v-btn>
              </v-card-actions>
            </v-card>
          </v-dialog>

          <!-- AI Poll Creation Dialog -->
          <v-dialog v-model="aiDialog" max-width="600px">
            <v-card>
              <v-card-title class="font-weight-bold">
                Generate Poll with AI
              </v-card-title>
              <v-card-text>
                <v-textarea
                  v-model="aiInput"
                  label="What topic would you like to create a poll about?"
                  placeholder="e.g., European capitals, programming languages, biology concepts..."
                  rows="3"
                  outlined
                  :disabled="aiLoading"
                ></v-textarea>

                <div v-if="generatedPoll" class="mt-4">
                  <v-divider class="mb-4"></v-divider>
                  <h3 class="mb-3">Generated Poll:</h3>
                  <v-card outlined class="pa-3">
                    <h4>{{ generatedPoll.title }}</h4>
                    <p class="text-body-2 grey--text">{{ generatedPoll.description }}</p>
                    <div v-for="(question, qIndex) in generatedPoll.questions" :key="qIndex" class="mt-3">
                      <strong>{{ qIndex + 1 }}. {{ question.text }}</strong>
                      <div v-if="question.options" class="ml-4 mt-1">
                        <div v-for="(option, oIndex) in question.options" :key="oIndex" class="text-body-2">
                          {{ String.fromCharCode(65 + oIndex) }}. {{ option }}
                        </div>
                      </div>
                    </div>
                  </v-card>
                </div>
              </v-card-text>
              <v-card-actions>
                <v-spacer></v-spacer>
                <v-btn @click="closeAIDialog">Cancel</v-btn>
                <v-btn
                  color="primary"
                  @click="generatePoll"
                  :disabled="!aiInput.trim() || aiLoading"
                  :loading="aiLoading"
                >
                  Generate Poll
                </v-btn>
                <v-btn
                  v-if="generatedPoll"
                  color="orange"
                  @click="regeneratePoll"
                  :disabled="aiLoading"
                >
                  Regenerate
                </v-btn>
                <v-btn
                  v-if="generatedPoll"
                  color="success"
                  @click="useGeneratedPoll"
                >
                  Use This Poll
                </v-btn>
              </v-card-actions>
            </v-card>
          </v-dialog>

          <!-- AI Loading Overlay -->
          <v-overlay :value="aiLoading" opacity="0.8">
            <div class="text-center">
              <v-progress-circular indeterminate size="64" color="primary"></v-progress-circular>
              <div class="mt-4 text-h6 white--text">Wait, we are creating a poll for you...</div>
            </div>
          </v-overlay>

          <!-- Active Polls -->
          <v-sheet class="section-block mb-8 pa-4" elevation="1">
            <h2 class="mb-4">Active Polls</h2>
            <v-row>
              <v-col v-for="(poll, i) in activePolls" :key="poll.id" cols="12" md="6">
                <v-card class="poll-card" elevation="2">
                  <v-card-title class="text-h6">{{ poll.title }}</v-card-title>
                  <v-card-text>
                    <p class="text-body-2">{{ poll.description }}</p>
                    <p class="mt-2 text-body-2"><strong>Start:</strong> {{ formatDateTime(poll.startDateTime) }}</p>
                    <p class="text-body-2"><strong>Time per Question:</strong> {{ poll.timePerQuestion }}s</p>
                  </v-card-text>
                  <v-card-actions>
                    <v-btn small outlined @click="editPoll(poll, i)">
                      Edit
                    </v-btn>
                    <v-btn small outlined color="error" @click="deletePoll(poll.id, i)">
                      Delete
                    </v-btn>
                    <v-btn small outlined color="grey" @click="archivePoll(poll.id, i)">
                      Archive
                    </v-btn>
                    <v-btn small outlined color="success" @click="viewResults(poll)">
                      Results
                    </v-btn>
                  </v-card-actions>
                </v-card>
              </v-col>
            </v-row>
            <div v-if="activePolls.length === 0" class="text-center text-body-1 grey--text">
              No active polls. Create your first poll!
            </div>
          </v-sheet>

          <!-- Archived Polls -->
          <v-sheet class="section-block pa-4" elevation="1">
            <h2 class="mb-4">Archived Polls</h2>
            <v-row>
              <v-col v-for="(poll, i) in archivedPolls" :key="poll.id" cols="12" md="6">
                <v-card class="poll-card" elevation="2">
                  <v-card-title class="text-h6">{{ poll.title }}</v-card-title>
                  <v-card-text>
                    <p class="text-body-2">{{ poll.description }}</p>
                    <v-chip small color="grey" text-color="white">Closed</v-chip>
                  </v-card-text>
                  <v-card-actions>
                    <v-btn small outlined color="success" @click="viewResults(poll)">
                      View Results
                    </v-btn>
                  </v-card-actions>
                </v-card>
              </v-col>
            </v-row>
            <div v-if="archivedPolls.length === 0" class="text-center text-body-1 grey--text">
              No archived polls.
            </div>
          </v-sheet>

          <!-- Results Dialog -->
          <v-dialog v-model="resultsDialog" max-width="1200px" scrollable>
            <v-card>
              <v-card-title class="font-weight-bold">
                Results for: {{ selectedPoll?.title }}
              </v-card-title>
              <v-card-text>
                <div v-if="loadingResults" class="text-center pa-4">
                  <v-progress-circular indeterminate color="primary"></v-progress-circular>
                  <div class="mt-2">Loading results...</div>
                </div>
                <div v-else-if="pollResults">
                  <div class="mb-4">
                    <v-chip color="primary" text-color="white">
                      Total Responses: {{ pollResults.totalResponses || 0 }}
                    </v-chip>
                  </div>
                  <div v-for="(question, qIndex) in pollResults.questions" :key="qIndex" class="question-result mb-6">
                    <h3 class="mb-3">{{ qIndex + 1 }}. {{ question.text }}</h3>

                    <div class="mb-4">
                      <div v-for="(option, oIndex) in question.options" :key="oIndex" class="option-result mb-3">
                        <div class="d-flex justify-space-between align-center mb-1">
                          <span class="font-weight-medium">{{ String.fromCharCode(65 + oIndex) }}. {{ option.text }}</span>
                          <span class="font-weight-bold">{{ option.count }} responses</span>
                        </div>
                        <v-progress-linear
                          :value="(option.count / Math.max(question.totalResponses, 1)) * 100"
                          :color="getBarColor(oIndex)"
                          height="24"
                          rounded
                        >
                          <template v-slot:default>
                            <strong class="white--text">{{ Math.round((option.count / Math.max(question.totalResponses, 1)) * 100) }}%</strong>
                          </template>
                        </v-progress-linear>
                      </div>
                    </div>
                  </div>
                </div>
                <div v-else class="text-center pa-4">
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
              <v-toolbar color="primary" dark>
                <v-toolbar-title>{{ editIndex >= 0 ? 'Edit Poll' : 'Create New Poll' }}</v-toolbar-title>
                <v-spacer></v-spacer>
                <v-btn icon @click="closeDialog">
                  <v-icon>mdi-close</v-icon>
                </v-btn>
              </v-toolbar>

              <v-card-text class="pa-6">
                <v-row>
                  <v-col cols="12" md="8">
                    <v-text-field
                      v-model="currentPoll.title"
                      label="Poll Title"
                      required
                      outlined
                    ></v-text-field>

                    <v-textarea
                      v-model="currentPoll.description"
                      label="Description"
                      rows="2"
                      outlined
                    ></v-textarea>

                    <v-row>
                      <v-col cols="12" md="6">
                        <v-select
                          v-model="currentPoll.visibility"
                          label="Publish to Class"
                          :items="['All Participants', ...classNames]"
                          outlined
                        ></v-select>
                      </v-col>
                      <v-col cols="12" md="6">
                        <v-text-field
                          v-model="currentPoll.password"
                          label="Password (Optional)"
                          type="password"
                          placeholder="e.g., funplay12"
                          outlined
                        ></v-text-field>
                      </v-col>
                    </v-row>

                    <v-row>
                      <v-col cols="12" md="4">
                        <v-text-field
                          v-model="currentPoll.startDate"
                          label="Start Date"
                          type="date"
                          outlined
                        ></v-text-field>
                      </v-col>
                      <v-col cols="12" md="4">
                        <v-text-field
                          v-model="currentPoll.startTime"
                          label="Start Time"
                          type="time"
                          outlined
                        ></v-text-field>
                      </v-col>
                      <v-col cols="12" md="4">
                        <v-text-field
                          v-model.number="currentPoll.timePerQuestion"
                          label="Time per Question (seconds)"
                          type="number"
                          outlined
                        ></v-text-field>
                      </v-col>
                    </v-row>

                    <v-switch
                      v-model="currentPoll.anonymous"
                      label="Anonymous Responses"
                      color="primary"
                    ></v-switch>
                  </v-col>
                </v-row>

                <v-divider class="my-6"></v-divider>

                <h3 class="mb-4">Questions</h3>

                <!-- Add New Question -->
                <v-card outlined class="mb-4 pa-4">
                  <h4 class="mb-3">Add New Question</h4>
                  <v-text-field
                    v-model="newQuestion.text"
                    label="Question Text"
                    outlined
                  ></v-text-field>

                  <v-select
                    v-model="newQuestion.type"
                    :items="['Multiple Choice', 'True/False']"
                    label="Question Type"
                    outlined
                  ></v-select>

                  <div v-if="newQuestion.type === 'Multiple Choice'">
                    <v-text-field
                      v-model="newOption"
                      label="Add Option"
                      outlined
                      @keyup.enter="addOption"
                    >
                      <template v-slot:append>
                        <v-btn icon @click="addOption" :disabled="!newOption.trim()">
                          Add
                        </v-btn>
                      </template>
                    </v-text-field>

                    <div v-if="newQuestion.options && newQuestion.options.length" class="mt-2">
                      <v-chip
                        v-for="(option, i) in newQuestion.options"
                        :key="i"
                        closable
                        @click:close="removeOption(i)"
                        class="ma-1"
                        color="primary"
                        text-color="white"
                      >
                        {{ String.fromCharCode(65 + i) }}. {{ option }}
                      </v-chip>
                    </div>
                  </div>

                  <v-btn
                    color="primary"
                    @click="addQuestion"
                    :disabled="!newQuestion.text || !newQuestion.type"
                    class="mt-2"
                  >
                    Add Question
                  </v-btn>
                </v-card>

                <!-- Existing Questions -->
                <div v-if="currentPoll.questions && currentPoll.questions.length > 0">
                  <h4 class="mb-3">Poll Questions ({{ currentPoll.questions.length }})</h4>
                  <v-card
                    v-for="(q, i) in currentPoll.questions"
                    :key="i"
                    outlined
                    class="mb-3 pa-4"
                  >
                    <div class="d-flex justify-space-between align-start">
                      <div class="flex-grow-1">
                        <div class="d-flex align-center mb-2">
                          <v-chip small color="primary" text-color="white" class="mr-2">
                            Question {{ i + 1 }}
                          </v-chip>
                          <v-chip small color="grey" text-color="white">
                            {{ q.type }}
                          </v-chip>
                        </div>

                        <div v-if="editingQuestion === i">
                          <v-text-field
                            v-model="q.text"
                            label="Question Text"
                            outlined
                            dense
                          ></v-text-field>

                          <div v-if="q.type === 'Multiple Choice' && q.options">
                            <div v-for="(opt, j) in q.options" :key="j" class="d-flex align-center mb-2">
                              <v-text-field
                                v-model="q.options[j]"
                                :label="`Option ${String.fromCharCode(65 + j)}`"
                                outlined
                                dense
                                class="mr-2"
                              ></v-text-field>
                              <v-btn icon small @click="removeQuestionOption(i, j)" color="error">
                                Delete
                              </v-btn>
                            </div>
                            <v-btn small outlined @click="addQuestionOption(i)">
                              Add Option
                            </v-btn>
                          </div>
                        </div>

                        <div v-else>
                          <p class="font-weight-medium mb-2">{{ q.text }}</p>
                          <div v-if="q.options && q.options.length">
                            <div v-for="(opt, j) in q.options" :key="j" class="text-body-2 ml-4">
                              {{ String.fromCharCode(65 + j) }}. {{ opt }}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div class="ml-4">
                        <v-btn
                          v-if="editingQuestion === i"
                          icon
                          small
                          @click="editingQuestion = -1"
                          color="success"
                        >
                          Save
                        </v-btn>
                        <v-btn
                          v-else
                          icon
                          small
                          @click="editingQuestion = i"
                          color="primary"
                        >
                          Edit
                        </v-btn>
                        <v-btn icon small @click="removeQuestion(i)" color="error">
                          Delete
                        </v-btn>
                      </div>
                    </div>
                  </v-card>
                </div>
              </v-card-text>

              <v-card-actions class="pa-6">
                <v-spacer></v-spacer>
                <v-btn large @click="closeDialog">Cancel</v-btn>
                <v-btn
                  large
                  color="primary"
                  @click="savePoll"
                  :disabled="!currentPoll.title || !currentPoll.questions || currentPoll.questions.length === 0 || saving"
                  :loading="saving"
                >
                  {{ editIndex >= 0 ? 'Update Poll' : 'Create Poll' }}
                </v-btn>
              </v-card-actions>
            </v-card>
          </v-dialog>
        </div>

        <!-- Class Management Section -->
        <div v-if="currentView === 'class-management'">
          <v-row class="mb-4 justify-space-between">
            <v-col>
              <h1 class="text-h5 font-weight-bold">Class Management</h1>
            </v-col>
            <v-col cols="auto">
              <v-btn color="primary" @click="showCreateClassDialog = true">Create New Class</v-btn>
            </v-col>
          </v-row>

          <v-sheet class="section-block mb-8 pa-4" elevation="1">
            <h2 class="mb-4">Your Classes</h2>
            <v-row>
              <v-col v-for="cls in classes" :key="cls.id" cols="12" md="6">
                <v-card class="class-card" elevation="2">
                  <v-card-title class="text-h6">{{ cls.name }}</v-card-title>
                  <v-card-text>
                    <p class="text-body-2"><strong>Total Students:</strong> {{ cls.students?.length || 0 }}</p>
                    <v-list dense v-if="cls.students && cls.students.length > 0">
                      <v-list-item v-for="(student, index) in cls.students" :key="student.id || index">
                        <v-list-item-content>
                          <v-list-item-title>{{ student.firstName }} {{ student.lastName }} ({{ student.email }})</v-list-item-title>
                        </v-list-item-content>
                        <v-list-item-action>
                          <v-btn icon small @click="removeStudent(cls.id, student.id)" color="error">
                            <v-icon>mdi-delete</v-icon>
                          </v-btn>
                        </v-list-item-action>
                      </v-list-item>
                    </v-list>
                    <div v-else class="text-body-2 grey--text">No students in this class.</div>
                  </v-card-text>
                  <v-card-actions>
                    <v-btn small outlined @click="editClass(cls)">Edit Class</v-btn>
                    <v-btn small outlined color="error" @click="deleteClass(cls.id)">Delete Class</v-btn>
                    <v-btn small color="success" @click="showAddStudentDialogFn(cls)">Add Student</v-btn>
                  </v-card-actions>
                </v-card>
              </v-col>
            </v-row>
            <div v-if="classes.length === 0" class="text-center text-body-1 grey--text">
              No classes created yet.
            </div>
          </v-sheet>

          <!-- Create/Edit Class Dialog -->
          <v-dialog v-model="showCreateClassDialog" max-width="500px">
            <v-card>
              <v-card-title class="font-weight-bold">
                {{ editingClassId ? 'Edit Class' : 'Create New Class' }}
              </v-card-title>
              <v-card-text>
                <v-text-field
                  v-model="newClass.name"
                  label="Class Name"
                  outlined
                  required
                ></v-text-field>
              </v-card-text>
              <v-card-actions>
                <v-spacer></v-spacer>
                <v-btn @click="cancelClassCreation">Cancel</v-btn>
                <v-btn color="primary" @click="saveClass" :disabled="!newClass.name.trim()">
                  {{ editingClassId ? 'Update Class' : 'Create Class' }}
                </v-btn>
              </v-card-actions>
            </v-card>
          </v-dialog>

          <!-- Add Student Dialog -->
          <v-dialog v-model="showAddStudentDialog" max-width="500px">
            <v-card>
              <v-card-title class="font-weight-bold">Add Student to {{ selectedClassForStudent?.name }}</v-card-title>
              <v-card-text>
                <v-select
                  v-model="selectedStudentEmailsToAdd"
                  :items="availableStudents"
                  item-title="email"
                  item-value="email"
                  label="Select Students"
                  multiple
                  chips
                  small-chips
                  outlined
                  clearable
                >
                  <template v-slot:item="{ props, item }">
                    <v-list-item
                      v-bind="props"
                      :title="item.raw.email"
                      :subtitle="`${item.raw.firstName} ${item.raw.lastName}`"
                    ></v-list-item>
                  </template>
                </v-select>
              </v-card-text>
              <v-card-actions>
                <v-spacer></v-spacer>
                <v-btn @click="cancelAddStudent">Cancel</v-btn>
                <v-btn color="primary" @click="addSelectedStudentsToClass" :disabled="selectedStudentEmailsToAdd.length === 0">
                  Add Selected Students
                </v-btn>
              </v-card-actions>
            </v-card>
          </v-dialog>
        </div>

        <!-- Loading overlay -->
        <v-overlay :value="loading">
          <v-progress-circular indeterminate size="64"></v-progress-circular>
        </v-overlay>

        <!-- Snackbars -->
        <v-snackbar v-model="errorSnackbar" color="error" timeout="5000">
          {{ errorMessage }}
          <template v-slot:action="{ attrs }">
            <v-btn text v-bind="attrs" @click="errorSnackbar = false">Close</v-btn>
          </template>
        </v-snackbar>

        <v-snackbar v-model="successSnackbar" color="success" timeout="3000">
          {{ successMessage }}
          <template v-slot:action="{ attrs }">
            <v-btn text v-bind="attrs" @click="errorSnackbar = false">Close</v-btn>
          </template>
        </v-snackbar>
      </v-container>
    </v-main>
  </v-app>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import pollService from '../services/PollServices'
import classService from '../services/ClassServices'
import userService from '../services/UserServices'

// --- Navigation and View State ---
const drawer = ref(false)
const currentView = ref('poll-quiz') // 'poll-quiz' or 'class-management'

function navigateTo(view) {
  currentView.value = view
  drawer.value = false // Close drawer after navigation
  // Load data relevant to the new view
  if (view === 'poll-quiz') {
    loadPolls()
  } else if (view === 'class-management') {
    loadClasses()
    loadAvailableStudents() // Load students when entering class management
  }
}

// --- Poll/Quiz Related Variables and Functions (EXISTING CODE) ---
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
const editingQuestion = ref(-1)

// AI-related reactive variables
const creationOptionsDialog = ref(false)
const aiDialog = ref(false)
const aiInput = ref('')
const aiLoading = ref(false)
const generatedPoll = ref(null)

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

function showCreationOptions() {
  creationOptionsDialog.value = true
}

function openAIDialog() {
  creationOptionsDialog.value = false
  aiDialog.value = true
}

function openManualDialog() {
  creationOptionsDialog.value = false
  openDialog()
}

function closeAIDialog() {
  aiDialog.value = false
  aiInput.value = ''
  generatedPoll.value = null
}

async function generatePoll() {
  if (!aiInput.value.trim()) return

  aiLoading.value = true
  try {
    const data = await pollService.generatePollWithAI(aiInput.value.trim())

    if (data.success && data.poll) {
      generatedPoll.value = data.poll
      showSuccess('Poll generated successfully!')
    } else {
      showError(data.message || 'Failed to generate poll. Please try a different topic.')
    }
  } catch (error) {
    console.error('AI API Error:', error)
    showError('Failed to generate poll. Please try again.')
  } finally {
    aiLoading.value = false
  }
}

async function regeneratePoll() {
  if (!aiInput.value.trim()) return

  aiLoading.value = true
  generatedPoll.value = null // Clear previous poll

  try {
    const data = await pollService.generatePollWithAI(aiInput.value.trim())

    if (data.success && data.poll) {
      generatedPoll.value = data.poll
      showSuccess('Poll regenerated successfully!')
    } else {
      showError(data.message || 'Failed to regenerate poll. Please try a different topic.')
    }
  } catch (error) {
    console.error('AI API Error:', error)
    showError('Failed to regenerate poll. Please try again.')
  } finally {
    aiLoading.value = false
  }
}

function useGeneratedPoll() {
  if (!generatedPoll.value) return

  currentPoll.value = {
    title: generatedPoll.value.title,
    description: generatedPoll.value.description,
    visibility: 'All Participants',
    password: '',
    startDateTime: '',
    timePerQuestion: 30,
    anonymous: false,
    questions: generatedPoll.value.questions.map(q => ({
      text: q.text,
      type: q.type,
      options: q.options || []
    }))
  }

  closeAIDialog()
  editIndex.value = -1
  dialog.value = true

  showSuccess('AI-generated poll loaded! You can now review and modify before saving.')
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
  editingQuestion.value = -1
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
  if (!currentPoll.value.title || !currentPoll.value.questions.length) {
    return showError('Title and at least one question required')
  }

  saving.value = true
  try {
    if (editIndex.value >= 0) {
      const id = polls.value[editIndex.value].id
      await pollService.updatePoll(id, currentPoll.value)
      showSuccess('Poll updated successfully')
    } else {
      await pollService.addPoll(currentPoll.value)
      showSuccess('Poll created successfully')
    }

    await loadPolls()
    dialog.value = false
  } catch (err) {
    showError(err.response?.data?.message || err.message || 'Save failed')
  } finally {
    saving.value = false
  }
}

async function deletePoll(id) {
  if (!confirm('Are you sure you want to delete this poll?')) return
  try {
    await pollService.deletePoll(id)
    showSuccess('Poll deleted successfully')
    await loadPolls()
  } catch {
    showError('Delete failed')
  }
}

async function archivePoll(id) {
  if (!confirm('Are you sure you want to archive this poll?')) return
  try {
    await pollService.archivePoll(id)
    showSuccess('Poll archived successfully')
    await loadPolls()
  } catch {
    showError('Archive failed')
  }
}

function editPoll(poll, idx) {
  editIndex.value = idx
  currentPoll.value = { ...poll }
  dialog.value = true
}

function closeDialog() {
  dialog.value = false
  editIndex.value = -1
  editingQuestion.value = -1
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
    currentPoll.value.questions = []
  }
  if (newQuestion.value.text && newQuestion.value.type) {
    currentPoll.value.questions.push({
      text: newQuestion.value.text,
      type: newQuestion.value.type,
      options: [...newQuestion.value.options]
    })
    newQuestion.value = { text: '', type: '', options: [] }
  } else {
    showError('Question text and type are required')
  }
}

function removeQuestion(i) {
  currentPoll.value.questions.splice(i, 1)
  editingQuestion.value = -1
}

function addQuestionOption(questionIndex) {
  if (!currentPoll.value.questions[questionIndex].options) {
    currentPoll.value.questions[questionIndex].options = []
  }
  currentPoll.value.questions[questionIndex].options.push('New Option')
}

function removeQuestionOption(questionIndex, optionIndex) {
  currentPoll.value.questions[questionIndex].options.splice(optionIndex, 1)
}

async function viewResults(poll) {
  selectedPoll.value = poll
  resultsDialog.value = true
  loadingResults.value = true
  startAutoRefresh()
  try {
    const results = await pollService.getPollResults(poll.id)

    if (!results || !results.questionResults || !Array.isArray(results.questionResults)) {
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
  } catch (err) {
    showError('Failed to load poll results')
    pollResults.value = null
  } finally {
    loadingResults.value = false
  }
}

function startAutoRefresh() {
  stopAutoRefresh()
  refreshInterval.value = setInterval(async () => {
    if (!selectedPoll.value) return
    try {
      const results = await pollService.getPollResults(selectedPoll.value.id)
      const totalResponses = results.totalResponses ||
        (results.questionResults.length > 0 ? results.questionResults[0].totalResponses : 0)

      pollResults.value = {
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
    } catch (err) {
      console.error('Failed to refresh poll results:', err)
    }
  }, 2000)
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

function formatDateTime(dateTime) {
  if (!dateTime) return "Not scheduled"
  return new Date(dateTime).toLocaleString()
}

const activePolls = computed(() => polls.value.filter(p => p.status !== 'Closed'))
const archivedPolls = computed(() => polls.value.filter(p => p.status === 'Closed'))

// --- Class Management Related Variables and Functions (UPDATED CODE) ---
const classes = ref([]) // Now fetched from backend
const showCreateClassDialog = ref(false)
const newClass = ref({ id: null, name: '' }) // Students array removed from here
const editingClassId = ref(null) // To track which class is being edited

const showAddStudentDialog = ref(false)
const selectedClassForStudent = ref(null)
const availableStudents = ref([]) // New: To store all available student users
const selectedStudentEmailsToAdd = ref([]) // New: To store selected student emails from the dropdown

// Computed property to get class names for the poll visibility select
const classNames = computed(() => classes.value.map(cls => cls.name))

async function loadClasses() {
  loading.value = true; // Use common loading indicator
  try {
    classes.value = await classService.getClasses();
    showSuccess('Classes loaded successfully!');
  } catch (err) {
    showError('Failed to load classes: ' + (err.message || 'Unknown error'));
  } finally {
    loading.value = false;
  }
}

async function loadAvailableStudents() {
  try {
    const students = await userService.getAllStudents();
    // No longer need fullNameAndEmail here, as we're using a custom slot for display
    availableStudents.value = students;
  } catch (err) {
    showError('Failed to load available students: ' + (err.message || 'Unknown error'));
  }
}

async function saveClass() {
  if (!newClass.value.name.trim()) {
    showError('Class name cannot be empty.');
    return;
  }
  loading.value = true; // Use common loading indicator
  try {
    if (editingClassId.value) {
      // Update existing class
      await classService.updateClass(editingClassId.value, newClass.value.name);
      showSuccess('Class updated successfully!');
    } else {
      // Create new class
      await classService.createClass(newClass.value.name);
      showSuccess('Class created successfully!');
    }
    await loadClasses(); // Reload classes after save
    cancelClassCreation();
  } catch (err) {
    showError('Failed to save class: ' + (err.response?.data?.message || err.message || 'Unknown error'));
  } finally {
    loading.value = false;
  }
}

function cancelClassCreation() {
  showCreateClassDialog.value = false
  newClass.value = { id: null, name: '' }
  editingClassId.value = null
}

function editClass(cls) {
  editingClassId.value = cls.id
  newClass.value = { id: cls.id, name: cls.name } // Only name is editable
  showCreateClassDialog.value = true
}

async function deleteClass(id) {
  if (!confirm('Are you sure you want to delete this class? This will also remove all associated students.')) return
  loading.value = true;
  try {
    await classService.deleteClass(id);
    showSuccess('Class deleted successfully!');
    await loadClasses(); // Reload classes after deletion
  } catch (err) {
    showError('Failed to delete class: ' + (err.response?.data?.message || err.message || 'Unknown error'));
  } finally {
    loading.value = false;
  }
}

function showAddStudentDialogFn(cls) {
  selectedClassForStudent.value = cls
  selectedStudentEmailsToAdd.value = [] // Reset selected students
  showAddStudentDialog.value = true
  loadAvailableStudents() // Load students when the dialog opens
}

async function addSelectedStudentsToClass() {
  if (!selectedClassForStudent.value || selectedStudentEmailsToAdd.value.length === 0) {
    showError('Please select at least one student.');
    return;
  }

  loading.value = true;
  try {
    for (const email of selectedStudentEmailsToAdd.value) {
      await classService.addStudentToClass(selectedClassForStudent.value.id, email);
    }
    showSuccess(`Selected students added to ${selectedClassForStudent.value.name}!`);
    await loadClasses(); // Reload classes to show new students
    cancelAddStudent();
  } catch (err) {
    showError('Failed to add students: ' + (err.response?.data?.message || err.message || 'Unknown error'));
  } finally {
    loading.value = false;
  }
}

async function removeStudent(classId, userId) {
  if (!confirm('Are you sure you want to remove this student from the class?')) return
  loading.value = true;
  try {
    await classService.removeStudentFromClass(classId, userId);
    showSuccess('Student removed successfully!');
    await loadClasses(); // Reload classes to reflect student removal
  } catch (err) {
    showError('Failed to remove student: ' + (err.response?.data?.message || err.message || 'Unknown error'));
  } finally {
    loading.value = false;
  }
}

function cancelAddStudent() {
  showAddStudentDialog.value = false
  selectedClassForStudent.value = null
  selectedStudentEmailsToAdd.value = []
}

onMounted(() => {
  // Load polls and classes when the component mounts
  loadPolls()
  loadClasses()
  // loadAvailableStudents() // This will be called when navigating to class management or opening the dialog
})
</script>

<style scoped>
.section-block {
  border-radius: 8px;
}

.poll-card, .class-card {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.poll-card .v-card-text, .class-card .v-card-text {
  flex-grow: 1;
}

.creation-option-card {
  cursor: pointer;
  transition: all 0.3s ease;
}

.creation-option-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
}
</style>
