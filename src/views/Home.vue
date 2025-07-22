<template>
  <v-container>
    <h2 class="welcome">Welcome, {{ firstName }}</h2>

    <!-- Active Polls Section -->
    <div class="poll-section">
      <h3>Available Polls</h3>

      <div v-if="loading" class="center">
        <v-progress-circular indeterminate color="primary" />
        <p>Loading polls...</p>
      </div>

      <div v-else-if="activePolls.length === 0" class="center">
        <v-icon size="64" color="grey">mdi-poll</v-icon>
        <p>No polls right now</p>
      </div>

      <v-row v-else>
        <v-col v-for="poll in activePolls" :key="poll.id" cols="12" md="6">
          <v-card class="poll-card">
            <v-card-title>{{ poll.title }}</v-card-title>
            <v-card-text>
              <p>{{ poll.description }}</p>
              <p><strong>Start:</strong> {{ formatTime(poll.startDateTime) }}</p>
              <p><strong>Questions:</strong> {{ poll.questions?.length || 0 }}</p>
              <p><strong>Time per Question:</strong> {{ poll.timePerQuestion }}s</p>
              <p><strong>Password:</strong> {{ poll.password ? 'Yes' : 'No' }}</p>
              <p v-if="poll.status === 'Finished'">Poll Completed!</p>
            </v-card-text>
            <v-card-actions>
              <v-btn v-if="poll.status !== 'Finished'" color="primary" @click="openPoll(poll)">Take Poll</v-btn>
              <v-btn v-if="poll.status === 'Finished'" color="red" @click="retakePoll(poll)">Re-take Poll</v-btn>
            </v-card-actions>
          </v-card>
        </v-col>
      </v-row>
    </div>

    <!-- Upcoming Polls Section -->
    <div class="poll-section">
      <h3>Upcoming Polls</h3>

      <v-row v-if="upcomingPolls.length > 0">
        <v-col v-for="poll in upcomingPolls" :key="poll.id" cols="12" md="6">
          <v-card class="poll-card upcoming">
            <v-card-title>{{ poll.title }}</v-card-title>
            <v-card-text>
              <p>{{ poll.description }}</p>
              <p><strong>Starts At:</strong> {{ formatTime(poll.startDateTime) }}</p>
              <p><strong>Questions:</strong> {{ poll.questions?.length || 0 }}</p>
              <p><strong>Time per Question:</strong> {{ poll.timePerQuestion }}s</p>
              <p><strong>Password:</strong> {{ poll.password ? 'Yes' : 'No' }}</p>
            </v-card-text>
            <v-card-actions>
              <v-btn disabled color="grey">Poll Not Started</v-btn>
            </v-card-actions>
          </v-card>
        </v-col>
      </v-row>

      <div v-else class="center">
        <v-icon size="64" color="grey">mdi-clock-time-four-outline</v-icon>
        <p>No upcoming polls</p>
      </div>
    </div>

    <!-- Poll Dialog Modal -->
    <v-dialog v-model="pollDialog" fullscreen scrollable transition="dialog-bottom-transition">
      <v-card>
        <v-card-title class="d-flex justify-space-between align-center">
          <span>{{ selectedPoll?.title }}</span>
          <v-btn icon @click="closePoll"><v-icon>mdi-close</v-icon></v-btn>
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
            
            <div class="timer-bar">
              <v-icon color="primary" class="mr-1">mdi-timer</v-icon>
              <span>{{ timeRemaining }}s</span>
            </div>

            <h3>Question {{ currentQuestionIndex + 1 }}</h3>
            <p class="question-text">{{ getQuestionText(currentQuestion) }}</p>

            <!-- Multiple Choice -->
            <v-radio-group v-if="currentQuestion.options" v-model="currentAnswer">
              <v-radio
                v-for="(option, index) in currentQuestion.options"
                :key="index"
                :value="getOptionValue(option)"
                :label="getOptionLabel(option)"
              />
            </v-radio-group>

            <!-- Open-ended fallback -->
            <v-textarea v-else v-model="currentAnswer" label="Your answer" rows="3" />

            <v-card-actions>
              <v-btn v-if="currentQuestionIndex > 0" @click="prevQuestion">Back</v-btn>
              <v-spacer />
              <v-btn color="primary" @click="nextQuestion" :disabled="!currentAnswer">
                {{ currentQuestionIndex === questions.length - 1 ? 'Submit' : 'Next' }}
              </v-btn>
            </v-card-actions>
          </div>

          <div v-else-if="pollStarted">
            <h3>Poll complete</h3>
            <p>Thanks for participating!</p>
            <v-btn color="primary" @click="closePoll">Close</v-btn>
          </div>

          <div v-else>
            <p>{{ selectedPoll?.description }}</p>
            <p><strong>Questions:</strong> {{ selectedPoll?.questions?.length || 0 }}</p>
            <p><strong>Time per question:</strong> {{ selectedPoll?.timePerQuestion }}s</p>
            <v-btn color="primary" @click="startPoll">Start</v-btn>
          </div>
        </v-card-text>
      </v-card>
    </v-dialog>
  </v-container>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import homeService from '../services/HomeService'

const firstName = ref('Guest')
const polls = ref([])
const loading = ref(true)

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

onMounted(async () => {
  const user = homeService.getUserInfo()
  if (user?.firstName) firstName.value = user.firstName
  else if (user?.email) firstName.value = user.email.split('@')[0]

  try {
    const allPolls = await homeService.getStudentPolls()
    polls.value = Array.isArray(allPolls) ? allPolls : []
  } catch {
    polls.value = []
  } finally {
    loading.value = false
  }
})

const now = () => new Date()

const activePolls = computed(() =>
  polls.value.filter(p =>
    p.status !== 'Closed' &&
    p.visibility === 'All Participants' &&
    new Date(p.startDateTime) <= now()
  )
)

const upcomingPolls = computed(() =>
  polls.value.filter(p =>
    p.visibility === 'All Participants' &&
    new Date(p.startDateTime) > now()
  )
)

const currentQuestion = computed(() =>
  questions.value[currentQuestionIndex.value] || {}
)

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
  const startTime = new Date(poll.startDateTime)
  if (startTime > now()) {
    alert(`This poll starts at ${formatTime(poll.startDateTime)}.`)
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

function submitPoll() {
  const user = homeService.getUserInfo()
  if (!selectedPoll.value.anonymous && !homeService.isAuthenticated()) {
    alert('Authentication required for this poll. Please log in.')
    return
  }

  try {
    const responses = answers.value.map((answer, index) => {
      const question = questions.value[index]

      let optionId

      if (question.type === 'Multiple Choice') {
        if (typeof answer === 'number') {
          optionId = answer
        } else {
          const selectedOption = question.options.find(opt => 
            opt.text === answer || opt.id === answer
          )
          optionId = selectedOption ? selectedOption.id : null
        }
      } else if (question.type === 'True/False') {
        const selectedOption = question.options.find(opt => opt.text === answer)
        optionId = selectedOption ? selectedOption.id : null
      } else {
        const selectedOption = question.options.find(opt => 
          opt.text === answer || opt.id === answer
        )
        optionId = selectedOption ? selectedOption.id : null
      }

      if (!optionId) {
        throw new Error(`Invalid answer "${answer}" for question "${question.text}"`)
      }

      return {
        questionId: question.id,
        optionId: optionId
      }
    })

    const pollData = { responses }

    homeService.submitPollResponse(selectedPoll.value.id, pollData)
      .then(() => {
        selectedPoll.value.status = 'Finished'
        closePoll()
      })
      .catch((error) => {
        alert('Error submitting poll. Please try again.')
      })

  } catch (error) {
    alert('Error preparing poll data: ' + error.message)
  }
}

function retakePoll(poll) {
  poll.status = 'Active' 
  openPoll(poll) 
}
</script>

<style scoped>
/* Overall container style */
.welcome {
  font-size: 1.4rem;
  text-align: center;
  margin: 2rem 0;
  color: #0077c8;
}

.poll-section {
  margin: 1.5rem 0;
  padding: 1rem;
  background-color: #f9f9f9;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 102, 255, 0.1);
}

/* Poll Cards */
.poll-card {
  margin-bottom: 1rem;
  border: 1px solid #ddd;
  border-radius: 8px;
  padding: 0.5rem;
  transition: 0.3s ease;
  background-color: #fff;
  box-shadow: 0 2px 6px rgba(0, 177, 247, 0.1);
  width: 100%;
}

.poll-card-title {
  font-weight: bold;
  color: #0077c8;
}

.center {
  text-align: center;
  padding: 2rem 0;
}

/* Button Styles */
.poll-btn {
  border-radius: 8px;
  font-weight: bold;
  padding: 0.8rem 1.5rem;
  transition: background-color 0.3s;
}

.poll-btn:hover {
  background-color: #1a9b00;
}

.poll-btn:disabled {
  background-color: #c7c7c7;
  cursor: not-allowed;
}


.poll-card.upcoming {
  background-color: #ffffff;
  border: 1px solid #000;
}

/* Timer bar styles */
.timer-bar {
  display: flex;
  align-items: center;
  margin-bottom: 1rem;
  font-size: 1.2rem;
}

.timer-bar v-icon {
  margin-right: 0.5rem;
}

.question-text {
  margin-bottom: 1rem;
  font-size: 1.2rem;
}

.center p {
  color: #0077c8;
  font-size: 1.2rem;
  margin-top: 1rem;
}

h3 {
  color: #0077c8;
  font-weight: 600;
  font-size: 1.5rem;
  margin-bottom: 1rem;
}

.v-card-text p {
  margin-bottom: 0.5rem;
}

.v-card-actions {
  display: flex;
  justify-content: space-between;
  padding-top: 1rem;
}

</style>
