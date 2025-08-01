<template>
  <v-container>
    <div class="d-flex justify-space-between align-center mb-4">
      <h2 class="welcome">Welcome, {{ firstName }}</h2>
      <v-btn 
        color="primary" 
        @click="refreshData" 
        :loading="refreshing"
        prepend-icon="mdi-refresh"
      >
        Refresh
      </v-btn>
    </div>

    <!-- Loading Overlay -->
    <v-overlay v-model="refreshing" class="align-center justify-center">
      <v-progress-circular
        indeterminate
        size="64"
        color="primary"
      />
      <p class="mt-4">Refreshing data...</p>
    </v-overlay>

    <!-- Class Selection View -->
    <div v-if="!selectedClass" class="classes-section">
      <h3>Your Classes</h3>

      <div v-if="loadingClasses" class="center">
        <v-progress-circular indeterminate color="primary" />
        <p>Loading your classes...</p>
      </div>

      <div v-else-if="userClasses.length === 0" class="center">
        <v-icon size="64" color="grey">mdi-school</v-icon>
        <p>You are not enrolled in any classes yet</p>
      </div>

      <v-row v-else>
        <v-col v-for="classItem in userClasses" :key="classItem.id" cols="12" md="6">
          <v-card class="class-card" hover @click="selectClass(classItem)">
            <v-card-title class="d-flex align-center">
              <v-icon class="mr-3" color="primary">mdi-school</v-icon>
              {{ classItem.name }}
            </v-card-title>
            <v-card-text>
              <p><strong>Instructor:</strong> {{ classItem.instructorName || 'N/A' }}</p>
              <div class="d-flex justify-space-between">
                <v-chip small color="success" text-color="white">
                  Active: {{ getActivePollsCount(classItem.name) }}
                </v-chip>
                <v-chip small color="warning" text-color="white">
                  Upcoming: {{ getUpcomingPollsCount(classItem.name) }}
                </v-chip>
                <v-chip small color="info" text-color="white">
                  Completed: {{ getCompletedPollsCount(classItem.name) }}
                </v-chip>
              </div>
            </v-card-text>
            <v-card-actions>
              <v-btn color="primary" @click.stop="selectClass(classItem)">
                View Polls
                <v-icon right>mdi-arrow-right</v-icon>
              </v-btn>
            </v-card-actions>
          </v-card>
        </v-col>
      </v-row>

      <!-- Global "All Participants" Polls Section -->
      <div v-if="availableGlobalPolls.length > 0 || completedGlobalPolls.length > 0" class="poll-section mt-8">
        <h3>General Polls</h3>
        
        <!-- Available Global Polls -->
        <div v-if="availableGlobalPolls.length > 0">
          <h4 class="mb-3">Available</h4>
          <v-row>
            <v-col v-for="poll in availableGlobalPolls" :key="poll.id" cols="12" md="6">
              <v-card class="poll-card">
                <v-card-title class="d-flex justify-space-between align-center">
                  {{ poll.title }}
                  <v-chip :color="poll.type === 'Quiz' ? 'orange' : 'blue'" small text-color="white">
                    {{ poll.type || 'Poll' }}
                  </v-chip>
                </v-card-title>
                <v-card-text>
                  <p>{{ poll.description }}</p>
                  <p><strong>Start:</strong> {{ formatTime(poll.startDateTime) }}</p>
                  <p><strong>Questions:</strong> {{ poll.questions?.length || 0 }}</p>
                  <p><strong>Time per Question:</strong> {{ poll.timePerQuestion }}s</p>
                  <p><strong>Password:</strong> {{ poll.password ? 'Yes' : 'No' }}</p>
                </v-card-text>
                <v-card-actions>
                  <v-btn color="primary" @click="openPoll(poll)">
                    Take {{ poll.type || 'Poll' }}
                  </v-btn>
                </v-card-actions>
              </v-card>
            </v-col>
          </v-row>
        </div>

        <!-- Completed Global Polls -->
        <div v-if="completedGlobalPolls.length > 0" class="mt-6">
          <h4 class="mb-3">Completed</h4>
          <v-row>
            <v-col v-for="poll in completedGlobalPolls" :key="poll.id" cols="12" md="6">
              <v-card class="poll-card completed-poll">
                <v-card-title class="d-flex justify-space-between align-center">
                  {{ poll.title }}
                  <div>
                    <v-chip :color="poll.type === 'Quiz' ? 'orange' : 'blue'" small text-color="white" class="mr-2">
                      {{ poll.type || 'Poll' }}
                    </v-chip>
                    <v-chip color="success" small text-color="white">Completed</v-chip>
                  </div>
                </v-card-title>
                <v-card-text>
                  <p>{{ poll.description }}</p>
                  <p><strong>Completed:</strong> {{ formatTime(getCompletionTime(poll.id)) }}</p>
                </v-card-text>
                <v-card-actions>
                  <v-btn disabled color="grey">Already Completed</v-btn>
                </v-card-actions>
              </v-card>
            </v-col>
          </v-row>
        </div>
      </div>
    </div>

    <!-- Class Polls View -->
    <div v-else class="class-polls-section">
      <!-- Header with back button -->
      <div class="d-flex align-center mb-4">
        <v-btn icon @click="goBackToClasses" class="mr-3">
          <v-icon>mdi-arrow-left</v-icon>
        </v-btn>
        <div>
          <h2>{{ selectedClass.name }}</h2>
          <p class="text-body-2 grey--text mb-0">Instructor: {{ selectedClass.instructorName || 'N/A' }}</p>
        </div>
      </div>

      <!-- Available Polls Section -->
      <div class="poll-section">
        <h3>Available Polls & Quizzes</h3>

        <div v-if="loading" class="center">
          <v-progress-circular indeterminate color="primary" />
          <p>Loading polls...</p>
        </div>

        <div v-else-if="classActivePolls.length === 0" class="center">
          <v-icon size="64" color="grey">mdi-poll</v-icon>
          <p>No active polls in this class right now</p>
        </div>

        <v-row v-else>
          <v-col v-for="poll in classActivePolls" :key="poll.id" cols="12" md="6">
            <v-card class="poll-card">
              <v-card-title class="d-flex justify-space-between align-center">
                {{ poll.title }}
                <v-chip :color="poll.type === 'Quiz' ? 'orange' : 'blue'" small text-color="white">
                  {{ poll.type || 'Poll' }}
                </v-chip>
              </v-card-title>
              <v-card-text>
                <p>{{ poll.description }}</p>
                <p><strong>Start:</strong> {{ formatTime(poll.startDateTime) }}</p>
                <p><strong>Questions:</strong> {{ poll.questions?.length || 0 }}</p>
                <p><strong>Time per Question:</strong> {{ poll.timePerQuestion }}s</p>
                <p><strong>Password:</strong> {{ poll.password ? 'Yes' : 'No' }}</p>
              </v-card-text>
              <v-card-actions>
                <v-btn color="primary" @click="openPoll(poll)">
                  Take {{ poll.type || 'Poll' }}
                </v-btn>
              </v-card-actions>
            </v-card>
          </v-col>
        </v-row>
      </div>

      <!-- Upcoming Polls Section -->
      <div class="poll-section">
        <h3>Upcoming Polls & Quizzes</h3>

        <v-row v-if="classUpcomingPolls.length > 0">
          <v-col v-for="poll in classUpcomingPolls" :key="poll.id" cols="12" md="6">
            <v-card class="poll-card upcoming">
              <v-card-title class="d-flex justify-space-between align-center">
                {{ poll.title }}
                <v-chip :color="poll.type === 'Quiz' ? 'orange' : 'blue'" small text-color="white">
                  {{ poll.type || 'Poll' }}
                </v-chip>
              </v-card-title>
              <v-card-text>
                <p>{{ poll.description }}</p>
                <p><strong>Starts At:</strong> {{ formatTime(poll.startDateTime) }}</p>
                <p><strong>Questions:</strong> {{ poll.questions?.length || 0 }}</p>
                <p><strong>Time per Question:</strong> {{ poll.timePerQuestion }}s</p>
                <p><strong>Password:</strong> {{ poll.password ? 'Yes' : 'No' }}</p>
              </v-card-text>
              <v-card-actions>
                <v-btn disabled color="grey">Not Started Yet</v-btn>
              </v-card-actions>
            </v-card>
          </v-col>
        </v-row>

        <div v-else class="center">
          <v-icon size="64" color="grey">mdi-clock-time-four-outline</v-icon>
          <p>No upcoming polls in this class</p>
        </div>
      </div>

      <!-- Completed Polls Section -->
      <div class="poll-section">
        <h3>Completed Polls & Quizzes</h3>

        <v-row v-if="classCompletedPolls.length > 0">
          <v-col v-for="poll in classCompletedPolls" :key="poll.id" cols="12" md="6">
            <v-card class="poll-card completed-poll">
              <v-card-title class="d-flex justify-space-between align-center">
                {{ poll.title }}
                <div>
                  <v-chip :color="poll.type === 'Quiz' ? 'orange' : 'blue'" small text-color="white" class="mr-2">
                    {{ poll.type || 'Poll' }}
                  </v-chip>
                  <v-chip color="success" small text-color="white">Completed</v-chip>
                </div>
              </v-card-title>
              <v-card-text>
                <p>{{ poll.description }}</p>
                <p><strong>Completed:</strong> {{ formatTime(getCompletionTime(poll.id)) }}</p>
                <p><strong>Questions:</strong> {{ poll.questions?.length || 0 }}</p>
              </v-card-text>
              <v-card-actions>
                <v-btn disabled color="grey">Already Completed</v-btn>
              </v-card-actions>
            </v-card>
          </v-col>
        </v-row>

        <div v-else class="center">
          <v-icon size="64" color="grey">mdi-check-circle-outline</v-icon>
          <p>No completed polls or quizzes in this class</p>
        </div>
      </div>
    </div>

    <!-- Poll Dialog Modal -->
    <v-dialog v-model="pollDialog" fullscreen scrollable transition="dialog-bottom-transition">
      <v-card>
        <v-card-title class="d-flex justify-space-between align-center">
          <span>{{ selectedPoll?.title }}</span>
          <div class="d-flex align-center">
            <v-chip :color="selectedPoll?.type === 'Quiz' ? 'orange' : 'blue'" small text-color="white" class="mr-3">
              {{ selectedPoll?.type || 'Poll' }}
            </v-chip>
            <!-- Real-time Connection Status Indicator -->
            <v-chip 
              v-if="pollStarted && socketConnected" 
              small 
              color="success" 
              text-color="white" 
              class="mr-3"
            >
              <v-icon small class="mr-1">mdi-wifi</v-icon>
              Live
            </v-chip>
            <v-btn icon @click="closePoll"><v-icon>mdi-close</v-icon></v-btn>
          </div>
        </v-card-title>
        <v-divider />

        <v-card-text class="pa-4">
          <div v-if="selectedPoll?.password && !passwordVerified">
            <v-text-field
              v-model="enteredPassword"
              label="Enter password"
              type="password"
              :error-messages="passwordError"
              @keyup.enter="verifyPassword"
            />
            <v-btn color="primary" @click="verifyPassword" :disabled="!enteredPassword">Submit</v-btn>
          </div>

          <div v-else-if="pollStarted && currentQuestionIndex < questions.length">
            <v-progress-linear :value="((currentQuestionIndex + 1) / questions.length) * 100" color="primary" class="mb-4" />
            
            <div class="d-flex justify-space-between align-center mb-4">
              <div class="timer-bar d-flex align-center">
                <v-icon color="primary" class="mr-1">mdi-timer</v-icon>
                <span class="text-h6">{{ timeRemaining }}s</span>
              </div>
              <div class="text-body-2 grey--text">
                Question {{ currentQuestionIndex + 1 }} of {{ questions.length }}
              </div>
            </div>

            <!-- Real-time Answer Status -->
            <div v-if="answerSentStatus" class="mb-3">
              <v-alert 
                :type="answerSentStatus.type" 
                dense 
                dismissible 
                @input="answerSentStatus = null"
              >
                {{ answerSentStatus.message }}
              </v-alert>
            </div>

            <v-card class="mb-4" elevation="2">
              <v-card-text>
                <h3 class="mb-3">{{ getQuestionText(currentQuestion) }}</h3>

                <!-- Multiple Choice -->
                <v-radio-group 
                  v-if="currentQuestion.options && currentQuestion.type !== 'Open-ended'" 
                  v-model="currentAnswer"
                  @change="handleAnswerChange"
                >
                  <v-radio
                    v-for="(option, index) in currentQuestion.options"
                    :key="index"
                    :value="getOptionValue(option)"
                    :label="getOptionLabel(option)"
                    class="mb-2"
                  />
                </v-radio-group>

                <!-- Open-ended -->
                <v-textarea 
                  v-else 
                  v-model="currentAnswer" 
                  label="Your answer" 
                  rows="4"
                  outlined
                  counter
                  maxlength="500"
                  @input="handleAnswerChangeDebounced"
                />
              </v-card-text>
            </v-card>

            <v-card-actions class="justify-space-between">
              <v-btn 
                v-if="currentQuestionIndex > 0" 
                @click="prevQuestion"
                outlined
              >
                <v-icon left>mdi-arrow-left</v-icon>
                Previous
              </v-btn>
              <v-spacer v-else />
              
              <v-btn 
                color="primary" 
                @click="nextQuestion" 
                :disabled="!currentAnswer"
                size="large"
              >
                {{ currentQuestionIndex === questions.length - 1 ? 'Submit' : 'Next' }}
                <v-icon right v-if="currentQuestionIndex < questions.length - 1">mdi-arrow-right</v-icon>
                <v-icon right v-else>mdi-check</v-icon>
              </v-btn>
            </v-card-actions>
          </div>

          <div v-else-if="pollStarted">
            <div class="text-center">
              <v-icon size="64" color="success">mdi-check-circle</v-icon>
              <h3 class="mt-4 mb-2">{{ selectedPoll?.type || 'Poll' }} Complete!</h3>
              <p class="text-body-1">Thank you for your participation.</p>
              <v-btn color="primary" @click="closePoll" class="mt-4">Close</v-btn>
            </div>
          </div>

          <div v-else>
            <v-card elevation="0" class="mb-4">
              <v-card-text>
                <p class="text-body-1">{{ selectedPoll?.description }}</p>
                <v-divider class="my-4" />
                <div class="d-flex justify-space-around text-center">
                  <div>
                    <v-icon color="primary" size="24">mdi-help-circle</v-icon>
                    <p class="text-caption mt-1">{{ selectedPoll?.questions?.length || 0 }} Questions</p>
                  </div>
                  <div>
                    <v-icon color="primary" size="24">mdi-timer</v-icon>
                    <p class="text-caption mt-1">{{ selectedPoll?.timePerQuestion || 0 }}s per question</p>
                  </div>
                  <div>
                    <v-icon color="primary" size="24">mdi-lock</v-icon>
                    <p class="text-caption mt-1">{{ selectedPoll?.password ? 'Password Required' : 'No Password' }}</p>
                  </div>
                </div>
              </v-card-text>
            </v-card>
            <div class="text-center">
              <v-btn color="primary" size="large" @click="startPoll">
                Start {{ selectedPoll?.type || 'Poll' }}
                <v-icon right>mdi-play</v-icon>
              </v-btn>
            </div>
          </div>
        </v-card-text>
      </v-card>
    </v-dialog>

    <!-- Snackbar for notifications -->
    <v-snackbar
      v-model="snackbar"
      :color="snackbarColor"
      :timeout="4000"
      top
      right
    >
      {{ snackbarText }}
      <template v-slot:actions>
        <v-btn
          color="white"
          variant="text"
          @click="snackbar = false"
        >
          Close
        </v-btn>
      </template>
    </v-snackbar>
  </v-container>
</template>
<script setup>
import { ref, computed, onMounted } from 'vue'
import homeService from '../services/homeService'

// User and data state
const firstName = ref('Guest')
const polls = ref([])
const userClasses = ref([])
const selectedClass = ref(null)
const loading = ref(true)
const loadingClasses = ref(true)
const refreshing = ref(false)

// Snackbar state
const snackbar = ref(false)
const snackbarText = ref('')
const snackbarColor = ref('success')

// Poll dialog state
const pollDialog = ref(false)
const selectedPoll = ref(null)
const enteredPassword = ref('')
const passwordVerified = ref(false)
const passwordError = ref('')
const pollStarted = ref(false)
const currentQuestionIndex = ref(0)
const questions = ref([])
const answers = ref([])
const currentAnswer = ref('')
const timeRemaining = ref(0)
const timerInterval = ref(null)

// Completion tracking
const completedPollIds = ref(new Set())

onMounted(async () => {
  await initializeData()
})

async function initializeData() {
  const user = homeService.getUserInfo()
  if (user?.firstName) firstName.value = user.firstName
  else if (user?.email) firstName.value = user.email.split('@')[0]
  loadCompletedPolls()
  await loadUserClasses()
  await loadAllPolls()
}

async function refreshData() {
  refreshing.value = true
  try {
    polls.value = []
    userClasses.value = []
    await loadUserClasses()
    await loadAllPolls()
  } catch (error) {
    console.error('Error refreshing data:', error)
  } finally {
    refreshing.value = false
  }
}

async function loadUserClasses() {
  loadingClasses.value = true
  try {
    const classes = await homeService.getUserClasses()
    userClasses.value = Array.isArray(classes) ? classes : []
  } catch (error) {
    console.error('Error loading user classes:', error)
    userClasses.value = []
  } finally {
    loadingClasses.value = false
  }
}

async function loadAllPolls() {
  loading.value = true
  try {
    const allPolls = await homeService.getAllPolls()
    polls.value = Array.isArray(allPolls) ? allPolls : []
  } catch (error) {
    console.error('Error loading polls:', error)
    polls.value = []
  } finally {
    loading.value = false
  }
}

// Completion tracking functions
function loadCompletedPolls() {
  const user = homeService.getUserInfo()
  const userId = user?.id || user?.email || 'guest'
  const completed = JSON.parse(localStorage.getItem(`completedPolls_${userId}`) || '[]')
  completedPollIds.value = new Set(completed)
}

function saveCompletedPoll(pollId) {
  const user = homeService.getUserInfo()
  const userId = user?.id || user?.email || 'guest'
  completedPollIds.value.add(pollId)
  localStorage.setItem(`completedPolls_${userId}`, JSON.stringify([...completedPollIds.value]))
}

function getCompletionTime(pollId) {
  const user = homeService.getUserInfo()
  const userId = user?.id || user?.email || 'guest'
  const completionTimes = JSON.parse(localStorage.getItem(`completionTimes_${userId}`) || '{}')
  return completionTimes[pollId] || new Date().toISOString()
}

function saveCompletionTime(pollId) {
  const user = homeService.getUserInfo()
  const userId = user?.id || user?.email || 'guest'
  const completionTimes = JSON.parse(localStorage.getItem(`completionTimes_${userId}`) || '{}')
  completionTimes[pollId] = new Date().toISOString()
  localStorage.setItem(`completionTimes_${userId}`, JSON.stringify(completionTimes))
}

const now = () => new Date()

// Computed properties for poll filtering
const availableGlobalPolls = computed(() =>
  polls.value.filter(p =>
    !completedPollIds.value.has(p.id) &&
    p.status !== 'Closed' &&
    p.visibility === 'All Participants' &&
    new Date(p.startDateTime) <= now()
  )
)

const completedGlobalPolls = computed(() =>
  polls.value.filter(p =>
    completedPollIds.value.has(p.id) &&
    p.visibility === 'All Participants'
  )
)

const classActivePolls = computed(() => {
  if (!selectedClass.value) return []
  return polls.value.filter(p =>
    !completedPollIds.value.has(p.id) &&
    p.status !== 'Closed' &&
    p.visibility === selectedClass.value.name &&
    new Date(p.startDateTime) <= now()
  )
})

const classUpcomingPolls = computed(() => {
  if (!selectedClass.value) return []
  return polls.value.filter(p =>
    !completedPollIds.value.has(p.id) &&
    p.visibility === selectedClass.value.name &&
    new Date(p.startDateTime) > now()
  )
})

const classCompletedPolls = computed(() => {
  if (!selectedClass.value) return []
  return polls.value.filter(p =>
    completedPollIds.value.has(p.id) &&
    p.visibility === selectedClass.value.name
  )
})

const currentQuestion = computed(() =>
  questions.value[currentQuestionIndex.value] || {}
)

function getActivePollsCount(className) {
  return polls.value.filter(p =>
    !completedPollIds.value.has(p.id) &&
    p.status !== 'Closed' &&
    p.visibility === className &&
    new Date(p.startDateTime) <= now()
  ).length
}

function getUpcomingPollsCount(className) {
  return polls.value.filter(p =>
    !completedPollIds.value.has(p.id) &&
    p.visibility === className &&
    new Date(p.startDateTime) > now()
  ).length
}

function getCompletedPollsCount(className) {
  return polls.value.filter(p =>
    completedPollIds.value.has(p.id) &&
    p.visibility === className
  ).length
}

function selectClass(classItem) {
  selectedClass.value = classItem
}

function goBackToClasses() {
  selectedClass.value = null
}

function showSnackbar(message, color = 'success') {
  snackbarText.value = message
  snackbarColor.value = color
  snackbar.value = true
}

function formatTime(dt) {
  return dt ? new Date(dt).toLocaleString() : 'N/A'
}

function getQuestionText(q) {
  return q.text || q.question || q.questionText || 'Untitled Question'
}

function getOptionLabel(option) {
  return typeof option === 'object'
    ? option.label || option.text || option.value || JSON.stringify(option)
    : String(option)
}

function getOptionValue(option) {
  return typeof option === 'object'
    ? option.value || option.text || option.label || String(option)
    : String(option)
}

function openPoll(poll) {
  if (completedPollIds.value.has(poll.id)) {
    showSnackbar('This poll/quiz has already been completed and cannot be retaken.', 'warning')
    return
  }

  const startTime = new Date(poll.startDateTime)
  if (startTime > now()) {
    showSnackbar(`This poll starts at ${formatTime(poll.startDateTime)}.`, 'info')
    return
  }

  selectedPoll.value = poll
  pollDialog.value = true
  passwordVerified.value = !poll.password
  enteredPassword.value = ''
  passwordError.value = ''
  resetPollState()
}

function closePoll() {
  stopTimer()
  pollDialog.value = false
  selectedPoll.value = null
  resetPollState()
}

function resetPollState() {
  pollStarted.value = false
  currentQuestionIndex.value = 0
  questions.value = []
  answers.value = []
  currentAnswer.value = ''
  timeRemaining.value = 0
  passwordVerified.value = false
}

function verifyPassword() {
  if (enteredPassword.value === selectedPoll.value.password) {
    passwordVerified.value = true
    passwordError.value = ''
  } else {
    passwordError.value = 'Incorrect password'
  }
}

function startPoll() {
  questions.value = selectedPoll.value.questions || []
  answers.value = new Array(questions.value.length).fill('')
  currentQuestionIndex.value = 0
  currentAnswer.value = ''
  pollStarted.value = true
  startTimer()
}

function startTimer() {
  stopTimer()
  timeRemaining.value = selectedPoll.value.timePerQuestion || 30
  timerInterval.value = setInterval(() => {
    timeRemaining.value--
    if (timeRemaining.value <= 0) {
      nextQuestion()
    }
  }, 1000)
}

function stopTimer() {
  if (timerInterval.value) {
    clearInterval(timerInterval.value)
    timerInterval.value = null
  }
}

function nextQuestion() {
  answers.value[currentQuestionIndex.value] = currentAnswer.value
  if (currentQuestionIndex.value < questions.value.length - 1) {
    currentQuestionIndex.value++
    currentAnswer.value = answers.value[currentQuestionIndex.value] || ''
    startTimer()
  } else {
    stopTimer()
    submitPoll()
  }
}

function prevQuestion() {
  answers.value[currentQuestionIndex.value] = currentAnswer.value
  if (currentQuestionIndex.value > 0) {
    currentQuestionIndex.value--
    currentAnswer.value = answers.value[currentQuestionIndex.value] || ''
    startTimer()
  }
}

// Poll submission
function submitPoll() {
  const user = homeService.getUserInfo()
  if (!selectedPoll.value.anonymous && !homeService.isAuthenticated()) {
    showSnackbar('Authentication required for this poll. Please log in.', 'error')
    return
  }

  try {
    const responses = answers.value.map((answer, index) => {
      const question = questions.value[index]
      let optionId

      if (question.type === 'Multiple Choice' || question.type === 'True/False') {
        if (typeof answer === 'number') {
          optionId = answer
        } else {
          const selectedOption = question.options?.find(opt => 
            opt.text === answer || opt.id === answer
          )
          optionId = selectedOption ? selectedOption.id : null
        }
      } else {
        optionId = answer
      }
      return {
        questionId: question.id,
        optionId: optionId,
        answer: answer
      }
    })

    const pollData = { responses }

    homeService.submitPollResponse(selectedPoll.value.id, pollData)
      .then(() => {
        saveCompletedPoll(selectedPoll.value.id)
        saveCompletionTime(selectedPoll.value.id)
        showSnackbar(`${selectedPoll.value.type || 'Poll'} submitted successfully! Thank you for your participation.`, 'success')
        closePoll()
      })
      .catch((error) => {
        console.error('Submission error:', error)
        showSnackbar('Error submitting poll. Please try again.', 'error')
      })

  } catch (error) {
    console.error('Poll data preparation error:', error)
    showSnackbar('Error preparing poll data: ' + error.message, 'error')
  }
}
</script>

<style scoped>
.welcome {
  color: #1976d2;
  font-weight: 300;
}

.class-card {
  transition: transform 0.2s;
  cursor: pointer;
}

.class-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0,0,0,0.15);
}

.poll-card {
  transition: transform 0.2s;
  height: 100%;
}

.poll-card:hover {
  transform: translateY(-1px);
}

.completed-poll {
  opacity: 0.8;
  border-left: 4px solid #4caf50;
}

.upcoming {
  border-left: 4px solid #ff9800;
}

.center {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 200px;
  text-align: center;
}

.timer-bar {
  background: linear-gradient(45deg, #1976d2, #42a5f5);
  color: white;
  padding: 8px 16px;
  border-radius: 20px;
  display: inline-flex;
  align-items: center;
}

.poll-section {
  margin-bottom: 2rem;
}

.poll-section h3 {
  color: #424242;
  margin-bottom: 1rem;
  border-bottom: 2px solid #e0e0e0;
  padding-bottom: 0.5rem;
}

.poll-section h4 {
  color: #666;
  margin-bottom: 1rem;
}
.v-card {
  border-radius: 8px;
}
.v-radio-group .v-radio {
  margin-bottom: 8px;
}
.v-overlay .v-progress-circular {
  margin-bottom: 16px;
}
@media (max-width: 600px) {
  .d-flex.justify-space-between {
    flex-direction: column;
    gap: 1rem;
  }
  
  .timer-bar {
    margin-bottom: 1rem;
  }
}
@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
.poll-card {
  animation: fadeIn 0.3s ease-out;
}
.text-center .v-icon {
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0% { transform: scale(1); }
  50% { transform: scale(1.1); }
  100% { transform: scale(1); }
}
.v-text-field {
  margin-bottom: 1rem;
}
.v-progress-linear {
  border-radius: 4px;
  overflow: hidden;
}
.v-card-actions {
  padding: 16px;
}
.v-chip {
  font-weight: 500;
}
.v-btn + .v-btn {
  margin-left: 8px;
}
.d-flex.align-center {
  gap: 8px;
}
.v-btn:not(.v-btn--disabled):hover {
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(0,0,0,0.2);
}
.text-body-2.grey--text {
  font-weight: 500;
}
</style>