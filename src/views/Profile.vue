<template>
  <div class="profile-wrapper">
    <h2 class="profile-title">User Profile</h2>

    <div v-if="isLoading" class="status">Loading profile...</div>
    <div v-else-if="errorMessage" class="status error">{{ errorMessage }}</div>

    <div v-else class="profile-content">
      <div class="profile-section">
        <h3 class="section-title">Personal Information</h3>
        <div class="profile-grid">
          <div class="field">
            <label>First Name</label>
            <div>{{ user.firstName }}</div>
          </div>
          <div class="field">
            <label>Last Name</label>
            <div>{{ user.lastName }}</div>
          </div>
          <div class="field">
            <label>Email</label>
            <div>{{ user.email }}</div>
          </div>
          <div class="field">
            <label>Role</label>
            <div>{{ user.role }}</div>
          </div>
          <div class="field" v-if="user.role?.toLowerCase() === 'student'">
            <label>Degree</label>
            <div>{{ user.subRole || 'N/A' }}</div>
          </div>
          <div class="field">
            <label>Joined</label>
            <div>{{ formatDate(user.createdAt) }}</div>
          </div>
        </div>
      </div>

      <div class="profile-section" v-if="user.role?.toLowerCase() === 'student'">
        <h3 class="section-title">Completed Quizzes</h3>

        <div v-if="loadingQuizzes" class="status">Loading completed quizzes...</div>
        <div v-else-if="quizError" class="status error">{{ quizError }}</div>
        <div v-else-if="completedQuizzes.length === 0" class="status">
          No completed quizzes yet.
        </div>

        <div v-else>
          <div class="quiz-filters">
            <div class="filter-group">
              <label for="sort-select">Sort by:</label>
              <select id="sort-select" v-model="sortOption" @change="sortQuizzes">
                <option value="date-desc">Date (newest first)</option>
                <option value="date-asc">Date (oldest first)</option>
                <option value="score-desc">Score (highest first)</option>
                <option value="score-asc">Score (lowest first)</option>
                <option value="title">Title (A-Z)</option>
              </select>
            </div>
            <div class="search-group">
              <input 
                type="text" 
                v-model="searchQuery" 
                placeholder="Search quizzes..." 
                @input="filterQuizzes"
              />
            </div>
          </div>

          <div class="quiz-list">
            <div 
              v-for="quiz in filteredQuizzes" 
              :key="quiz.id" 
              class="quiz-card"
              @click="viewQuizDetails(quiz)"
            >
              <div class="quiz-header">
                <h4 class="quiz-title">{{ quiz.title }}</h4>
                <div class="quiz-score" :class="getScoreClass(quiz.score)">
                  {{ quiz.score !== null ? `${quiz.score}%` : 'N/A' }}
                </div>
              </div>

              <div class="quiz-info">
                <div class="quiz-date">
                  <span class="label">Completed:</span>
                  {{ formatDateTime(quiz.completedAt) }}
                </div>
                <div class="quiz-stats">
                  <span class="stat">{{ quiz.totalQuestions }} questions</span>
                  <span class="stat" v-if="quiz.correctAnswers !== undefined">
                    {{ quiz.correctAnswers }} correct
                  </span>
                </div>
              </div>

              <div class="quiz-actions">
                <button class="view-details-btn">
                  View Details
                  <span class="arrow">→</span>
                </button>
              </div>
            </div>
          </div>
          
          <div v-if="filteredQuizzes.length === 0 && completedQuizzes.length > 0" class="status">
            No quizzes match your search criteria.
          </div>
        </div>
      </div>
    </div>

    <div v-if="showQuizModal" class="modal-overlay" @click="closeQuizModal">
      <div class="modal-content" @click.stop>
        <div class="modal-header">
          <h3>{{ selectedQuiz?.title }}</h3>
          <button class="close-btn" @click="closeQuizModal">×</button>
        </div>

        <div class="modal-body">
          <div class="quiz-summary">
            <div class="summary-item">
              <span class="summary-label">Score:</span>
              <span class="summary-value" :class="getScoreClass(selectedQuiz?.score)">
                {{ selectedQuiz?.score !== null ? `${selectedQuiz?.score}%` : 'N/A' }}
              </span>
            </div>
            <div class="summary-item">
              <span class="summary-label">Completed:</span>
              <span class="summary-value">{{ formatDateTime(selectedQuiz?.completedAt) }}</span>
            </div>
            <div class="summary-item">
              <span class="summary-label">Questions:</span>
              <span class="summary-value">{{ selectedQuiz?.totalQuestions }}</span>
            </div>
            <div class="summary-item" v-if="selectedQuiz?.correctAnswers !== undefined">
              <span class="summary-label">Correct:</span>
              <span class="summary-value">{{ selectedQuiz?.correctAnswers }}</span>
            </div>
          </div>

          <div v-if="loadingQuizDetails" class="status">Loading quiz details...</div>
          <div v-else-if="quizDetailsError" class="status error">{{ quizDetailsError }}</div>

          <div v-else-if="quizDetails?.questions" class="questions-section">
            <div class="quiz-stats-summary">
              <div class="stats-card">
                <div class="stats-value">{{ quizDetails.correctAnswers }}</div>
                <div class="stats-label">Correct Answers</div>
              </div>
              <div class="stats-card">
                <div class="stats-value">{{ quizDetails.totalQuestions - quizDetails.correctAnswers }}</div>
                <div class="stats-label">Incorrect Answers</div>
              </div>
              <div class="stats-card">
                <div class="stats-value">{{ quizDetails.totalQuestions }}</div>
                <div class="stats-label">Total Questions</div>
              </div>
              <div class="stats-card">
                <div class="stats-value" :class="getScoreClass(quizDetails.score)">{{ quizDetails.score }}%</div>
                <div class="stats-label">Overall Score</div>
              </div>
            </div>

            <h4>Questions & Answers</h4>
            <div 
              v-for="(question, index) in quizDetails.questions" 
              :key="question.id || index"
              class="question-item"
              :class="{'correct-question': question.isCorrect, 'incorrect-question': !question.isCorrect}"
            >
              <div class="question-header">
                <span class="question-number">{{ index + 1 }}.</span>
                <span class="question-text">{{ question.text || question.question }}</span>
                <span class="question-result" :class="question.isCorrect ? 'correct' : 'incorrect'">
                  {{ question.isCorrect ? '✓' : '✗' }}
                </span>
              </div>

              <div class="answer-details">
                <div class="user-answer">
                  <span class="answer-label">Your answer:</span>
                  <span class="answer-value" :class="question.isCorrect ? 'correct-answer' : 'incorrect-answer'">
                    {{ question.userAnswer }}
                  </span>
                </div>

                <div v-if="!question.isCorrect && question.correctAnswer" class="correct-answer-show">
                  <span class="answer-label">Correct answer:</span>
                  <span class="answer-value correct-answer">{{ question.correctAnswer }}</span>
                </div>
              </div>

              <div class="question-options" v-if="question.options && question.options.length > 0">
                <div class="options-label">All options:</div>
                <ul class="options-list">
                  <li v-for="(option, optIndex) in question.options" :key="optIndex"
                    :class="{
                      'correct-option': option.isCorrect,
                      'selected-option': option.text === question.userAnswer
                    }"
                  >
                    {{ option.text }}
                    <span v-if="option.isCorrect" class="option-marker correct">✓</span>
                    <span v-else-if="option.text === question.userAnswer" class="option-marker incorrect">✗</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import ProfileService from '../services/ProfileService'; 
import UserServices from '../services/UserServices'; 

const user = ref(null);
const isLoading = ref(true);
const errorMessage = ref('');

const completedQuizzes = ref([]);
const loadingQuizzes = ref(false);
const quizError = ref('');

const showQuizModal = ref(false);
const selectedQuiz = ref(null);
const quizDetails = ref(null);
const loadingQuizDetails = ref(false);
const quizDetailsError = ref('');

// User classes
const userClasses = ref([]);
const loadingClasses = ref(false);

// Filtering and sorting
const searchQuery = ref('');
const sortOption = ref('date-desc');
const classFilter = ref('all');

// Computed property for filtered and sorted quizzes
const filteredQuizzes = computed(() => {
  let result = [...completedQuizzes.value];
  
  // Apply search filter if there's a query
  if (searchQuery.value.trim()) {
    const query = searchQuery.value.toLowerCase();
    result = result.filter(quiz => 
      quiz.title.toLowerCase().includes(query)
    );
  }
  
  // Apply class filter
  if (classFilter.value && classFilter.value !== 'all') {
    if (classFilter.value === 'no-class') {
      result = result.filter(quiz => !quiz.class);
    } else {
      result = result.filter(quiz => quiz.class && quiz.class.id == classFilter.value);
    }
  }
  
  // Apply sorting
  switch (sortOption.value) {
    case 'date-desc':
      result.sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt));
      break;
    case 'date-asc':
      result.sort((a, b) => new Date(a.completedAt) - new Date(b.completedAt));
      break;
    case 'score-desc':
      result.sort((a, b) => (b.score || 0) - (a.score || 0));
      break;
    case 'score-asc':
      result.sort((a, b) => (a.score || 0) - (b.score || 0));
      break;
    case 'title':
      result.sort((a, b) => a.title.localeCompare(b.title));
      break;
  }
  
  return result;
});

onMounted(async () => {
  try {
    const profileResponse = await UserServices.getUserProfile();
    user.value = profileResponse.user;

    if (user.value.role?.toLowerCase() === 'student') {
      await Promise.all([
        loadCompletedQuizzes(),
        loadUserClasses()
      ]);
    }
  } catch (err) {
    console.error('Profile error:', err);
    errorMessage.value = 'Failed to load profile.';
  } finally {
    isLoading.value = false;
  }
});

async function loadCompletedQuizzes() {
  loadingQuizzes.value = true;
  quizError.value = '';

  try {
    const quizzes = await ProfileService.getCompletedQuizzes();
    
    // Sort by completion date (most recent first) by default
    completedQuizzes.value = quizzes.sort((a, b) => 
      new Date(b.completedAt) - new Date(a.completedAt)
    );
  } catch (err) {
    console.error('Error loading completed quizzes:', err);
    quizError.value = 'Failed to load completed quizzes.';
  } finally {
    loadingQuizzes.value = false;
  }
}

async function loadUserClasses() {
  loadingClasses.value = true;

  try {
    const classes = await ProfileService.getUserClasses();
    userClasses.value = classes;
  } catch (err) {
    console.error('Error loading user classes:', err);
    // Don't show error for classes as it's optional
  } finally {
    loadingClasses.value = false;
  }
}

async function viewQuizDetails(quiz) {
  selectedQuiz.value = quiz;
  showQuizModal.value = true;
  loadingQuizDetails.value = true;
  quizDetailsError.value = '';

  try {
    const details = await ProfileService.getQuizDetails(quiz.id);
    quizDetails.value = details;
  } catch (err) {
    console.error('Error loading quiz details:', err);
    quizDetailsError.value = 'Failed to load quiz details.';
  } finally {
    loadingQuizDetails.value = false;
  }
}

function closeQuizModal() {
  showQuizModal.value = false;
  selectedQuiz.value = null;
  quizDetails.value = null;
}

function sortQuizzes() {
  // The sorting is handled by the computed property
  // This function is just a placeholder for the change event
}

function filterQuizzes() {
  // The filtering is handled by the computed property
  // This function is just a placeholder for the input event
}

function formatDate(dateStr) {
  if (!dateStr) return 'N/A';
  return new Date(dateStr).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

function formatDateTime(dateStr) {
  if (!dateStr) return 'N/A';
  return new Date(dateStr).toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function getScoreClass(score) {
  if (score === null || score === undefined) return '';
  if (score >= 90) return 'excellent';
  if (score >= 80) return 'good';
  if (score >= 70) return 'average';
  return 'needs-improvement';
}
</script>

<style scoped>
.profile-wrapper {
  max-width: 800px;
  margin: 2rem auto;
  padding: 1.5rem;
  background-color: #fafafa;
  border: 1px solid #ddd;
  border-radius: 6px;
  font-family: system-ui, sans-serif;
}

/* Quiz Filters */
.quiz-filters {
  display: flex;
  justify-content: space-between;
  margin-bottom: 1rem;
  padding: 0.5rem;
  background: #f0f0f0;
  border-radius: 4px;
}

.filter-group, .search-group {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.filter-group label {
  font-size: 0.9rem;
  color: #555;
}

.filter-group select, .search-group input {
  padding: 0.4rem 0.6rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 0.9rem;
}

.search-group input {
  width: 200px;
}

/* Quiz Stats Summary */
.quiz-stats-summary {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
  gap: 1rem;
  margin-bottom: 1.5rem;
  padding: 1rem;
  background: #f5f5f5;
  border-radius: 8px;
  text-align: center;
}

.stats-card {
  padding: 0.75rem;
  background: white;
  border-radius: 6px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.05);
}

.stats-value {
  font-size: 1.5rem;
  font-weight: bold;
  margin-bottom: 0.25rem;
}

.stats-value.excellent { color: #4caf50; }
.stats-value.good { color: #2196f3; }
.stats-value.average { color: #ff9800; }
.stats-value.needs-improvement { color: #f44336; }

.stats-label {
  font-size: 0.8rem;
  color: #666;
}

/* Question Styling */
.question-item {
  margin-bottom: 1.5rem;
  padding: 1rem;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  background: #f9f9f9;
}

.correct-question {
  border-left: 4px solid #4caf50;
}

.incorrect-question {
  border-left: 4px solid #f44336;
}

.question-options {
  margin-top: 1rem;
  padding-top: 0.75rem;
  border-top: 1px dashed #ddd;
}

.options-label {
  font-size: 0.9rem;
  font-weight: 500;
  margin-bottom: 0.5rem;
  color: #555;
}

.options-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.options-list li {
  padding: 0.5rem;
  margin-bottom: 0.25rem;
  border-radius: 4px;
  font-size: 0.9rem;
  display: flex;
  justify-content: space-between;
}

.correct-option {
  background-color: rgba(76, 175, 80, 0.1);
}

.selected-option:not(.correct-option) {
  background-color: rgba(244, 67, 54, 0.1);
}

.option-marker {
  font-weight: bold;
}

.option-marker.correct {
  color: #4caf50;
}

.option-marker.incorrect {
  color: #f44336;
}

.profile-title {
  font-size: 1.8rem;
  margin-bottom: 1.5rem;
  border-bottom: 2px solid #0077c8;
  padding-bottom: 0.5rem;
  color: #223440;
}

.profile-content {
  display: flex;
  flex-direction: column;
  gap: 2rem;
}

.profile-section {
  background: white;
  border-radius: 8px;
  padding: 1.5rem;
  border: 1px solid #e0e0e0;
}

.section-title {
  font-size: 1.3rem;
  margin-bottom: 1rem;
  color: #223440;
  border-bottom: 1px solid #e0e0e0;
  padding-bottom: 0.5rem;
}

.status {
  text-align: center;
  font-size: 1rem;
  color: #555;
  padding: 1rem 0;
}

.error {
  color: #a00;
}

.profile-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem 2rem;
}

.field label {
  font-weight: bold;
  font-size: 0.95rem;
  color: #333;
  display: block;
  margin-bottom: 0.25rem;
}

.field div {
  font-size: 0.95rem;
  color: #555;
}

/* Quiz Styles */
.quiz-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.quiz-card {
  background: #f9f9f9;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  padding: 1rem;
  cursor: pointer;
  transition: all 0.2s ease;
}

.quiz-card:hover {
  background: #f0f0f0;
  border-color: #0077c8;
  transform: translateY(-1px);
}

.quiz-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 0.5rem;
}

.quiz-title {
  font-size: 1.1rem;
  font-weight: 600;
  color: #223440;
  margin: 0;
}

.quiz-score {
  font-weight: bold;
  font-size: 1rem;
  padding: 0.25rem 0.5rem;
  border-radius: 4px;
  color: white;
}

.quiz-score.excellent { background-color: #4caf50; }
.quiz-score.good { background-color: #2196f3; }
.quiz-score.average { background-color: #ff9800; }
.quiz-score.needs-improvement { background-color: #f44336; }

.quiz-info {
  margin-bottom: 0.75rem;
}

.quiz-date {
  font-size: 0.9rem;
  color: #666;
  margin-bottom: 0.25rem;
}

.quiz-stats {
  display: flex;
  gap: 1rem;
}

.stat {
  font-size: 0.85rem;
  color: #777;
}

.label {
  font-weight: 500;
}

.quiz-actions {
  text-align: right;
}

.view-details-btn {
  background: none;
  border: none;
  color: #0077c8;
  font-size: 0.9rem;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 0.25rem;
  margin-left: auto;
}

.arrow {
  transition: transform 0.2s ease;
}

.quiz-card:hover .arrow {
  transform: translateX(2px);
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
  padding: 1rem;
}

.modal-content {
  background: white;
  border-radius: 8px;
  max-width: 700px;
  width: 100%;
  max-height: 80vh;
  overflow-y: auto;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.5rem;
  border-bottom: 1px solid #e0e0e0;
}

.modal-header h3 {
  margin: 0;
  color: #223440;
}

.close-btn {
  background: none;
  border: none;
  font-size: 1.5rem;
  cursor: pointer;
  color: #666;
  padding: 0;
  width: 30px;
  height: 30px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.modal-body {
  padding: 1.5rem;
}

.quiz-summary {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1rem;
  margin-bottom: 2rem;
  padding: 1rem;
  background: #f9f9f9;
  border-radius: 6px;
}

.summary-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.summary-label {
  font-weight: 500;
  color: #666;
}

.summary-value {
  font-weight: 600;
  color: #223440;
}

.questions-section h4 {
  margin-bottom: 1rem;
  color: #223440;
}

.question-item {
  margin-bottom: 1.5rem;
  padding: 1rem;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
}

.question-header {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
}

.question-number {
  font-weight: 600;
  color: #0077c8;
  flex-shrink: 0;
}

.question-text {
  flex: 1;
  font-weight: 500;
}

.question-result {
  font-size: 1.2rem;
  font-weight: bold;
  flex-shrink: 0;
}

.question-result.correct {
  color: #4caf50;
}

.question-result.incorrect {
  color: #f44336;
}

.answer-details {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.user-answer, .correct-answer-show {
  display: flex;
  gap: 0.5rem;
}

.answer-label {
  font-weight: 500;
  color: #666;
  min-width: 100px;
}

.answer-value {
  font-weight: 500;
}

.correct-answer {
  color: #4caf50;
}

.incorrect-answer {
  color: #f44336;
}

@media (max-width: 768px) {
  .profile-wrapper {
    margin: 1rem;
    padding: 1rem;
  }
  
  .profile-grid {
    grid-template-columns: 1fr;
    gap: 1rem;
  }
  
  .quiz-header {
    flex-direction: column;
    gap: 0.5rem;
    align-items: flex-start;
  }
  
  .modal-content {
    margin: 1rem;
    max-height: 90vh;
  }
  
  .quiz-summary {
    grid-template-columns: 1fr;
  }
  
  .question-header {
    flex-direction: column;
    gap: 0.25rem;
  }
  
  .answer-details {
    margin-left: 0;
  }
}
</style>