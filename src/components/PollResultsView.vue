<template>
    <v-dialog v-model="isOpen" max-width="1000px" persistent>
      <v-card>
        <v-toolbar flat>
          <v-toolbar-title>{{ poll?.title || 'Results' }}</v-toolbar-title>
          <v-spacer></v-spacer>
          <div class="live-indicator">
            <div class="pulse-dot"></div>
            LIVE
          </div>
          <v-btn icon @click="closeDialog">
            <v-icon>mdi-close</v-icon>
          </v-btn>
        </v-toolbar>
  
        <v-card-text class="pa-4">
          <div v-if="loadingResults" class="text-center pa-8">
            <v-progress-circular indeterminate></v-progress-circular>
            <div class="mt-4">Loading results...</div>
          </div>
  
          <div v-else-if="pollResults">
            <!-- Stats -->
            <div class="stats-row mb-6">
              <div class="stat-item">
                <div class="stat-number">{{ pollResults.totalResponses || 0 }}</div>
                <div class="stat-label">Responses</div>
              </div>
              <div class="stat-item" v-if="poll?.type === 'quiz'">
                <div class="stat-number">{{ averageScore }}%</div>
                <div class="stat-label">Avg Score</div>
              </div>
              <div class="stat-item">
                <div class="stat-number">{{ pollResults.questions?.length || 0 }}</div>
                <div class="stat-label">Questions</div>
              </div>
              <div class="export-buttons">
                <v-btn @click="exportToCSV" outlined class="mr-2" :loading="exportingCSV">
                  <v-icon left small>mdi-file-excel</v-icon>
                  Export CSV
                </v-btn>
                <v-btn @click="exportToPDF" outlined :loading="exportingPDF">
                  <v-icon left small>mdi-file-pdf-box</v-icon>
                  Export PDF
                </v-btn>
              </div>
            </div>
  
            <!-- Leaderboard for Quiz -->
            <div v-if="poll?.type === 'quiz' && pollResults.userScores?.length > 0" class="mb-6">
              <h3 class="mb-4">Leaderboard</h3>
              <div class="leaderboard">
                <div 
                  v-for="(score, index) in pollResults.userScores.slice(0, 10)" 
                  :key="index"
                  class="leaderboard-item"
                >
                  <div class="rank">{{ index + 1 }}</div>
                  <div class="name">{{ score.userName }}</div>
                  <div class="score">{{ score.percentage }}%</div>
                </div>
              </div>
            </div>
  
            <!-- Questions -->
            <div class="questions-section">
              <h3 class="mb-4">Questions</h3>
              <div 
                v-for="(question, qIndex) in pollResults.questions" 
                :key="qIndex"
                class="question-card mb-4"
              >
                <div class="question-header">
                  <span class="question-number">{{ qIndex + 1 }}</span>
                  <span class="question-text">{{ question.text }}</span>
                  <span class="response-count">{{ question.totalResponses || 0 }} responses</span>
                </div>
  
                <div class="options-list">
                  <div 
                    v-for="(option, oIndex) in question.options" 
                    :key="oIndex" 
                    class="option-row"
                  >
                    <div class="option-left">
                      <div class="option-info">
                        <span class="option-label">{{ String.fromCharCode(65 + oIndex) }}</span>
                        <span class="option-text">{{ option.text }}</span>
                        <span v-if="poll?.type === 'quiz' && option.isCorrect" class="correct-mark">✓</span>
                      </div>
                    </div>
                    
                    <div class="option-right">
                      <div class="bar-container">
                        <div 
                          class="horizontal-bar"
                          :class="{ 'correct-bar': poll?.type === 'quiz' && option.isCorrect }"
                          :style="{ width: getBarWidth(option.count, question.totalResponses) + '%' }"
                        ></div>
                      </div>
                      <div class="option-stats">
                        <span class="count">{{ option.count }}</span>
                        <span class="percentage">({{ getPercentage(option.count, question.totalResponses) }}%)</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
  
          <div v-else class="text-center pa-8">
            <div>No results available</div>
            <div class="text-caption">Results will appear as participants respond</div>
          </div>
        </v-card-text>
      </v-card>
    </v-dialog>
  </template>
  
  <script setup>
  import { ref, computed, watch } from 'vue'
  import pollService from '../services/PollServices'
  import { exportResultsToCSV, exportResultsToPDF } from '../components/Export'
  
  const props = defineProps({
    modelValue: { type: Boolean, default: false },
    poll: { type: Object, default: null }
  })
  
  const emit = defineEmits(['update:modelValue', 'error'])
  
  const loadingResults = ref(false)
  const pollResults = ref(null)
  const exportingCSV = ref(false)
  const exportingPDF = ref(false)
  
  const isOpen = computed({
    get: () => props.modelValue,
    set: (value) => emit('update:modelValue', value)
  })
  
  const averageScore = computed(() => {
    if (!pollResults.value?.userScores?.length) return 0
    const total = pollResults.value.userScores.reduce((sum, score) => sum + score.percentage, 0)
    return Math.round(total / pollResults.value.userScores.length)
  })
  
  function getPercentage(count, total) {
    if (!total || total === 0) return 0
    return Math.round((count / total) * 100)
  }
  
  function getBarWidth(count, total) {
    if (!total || total === 0) return 0
    return Math.max(2, (count / total) * 100) // Minimum 2% width for visibility
  }
  
  async function exportToCSV() {
    if (!pollResults.value || !props.poll) {
      emit('error', 'No data available to export')
      return
    }
    
    exportingCSV.value = true
    try {
      await exportResultsToCSV(pollResults.value, props.poll)
    } catch (error) {
      console.error('CSV Export failed:', error)
      emit('error', `CSV export failed: ${error.message}`)
    } finally {
      exportingCSV.value = false
    }
  }
  
  async function exportToPDF() {
    if (!pollResults.value || !props.poll) {
      emit('error', 'No data available to export')
      return
    }
    
    exportingPDF.value = true
    try {
      await exportResultsToPDF(pollResults.value, props.poll)
    } catch (error) {
      console.error('PDF Export failed:', error)
      emit('error', `PDF export failed: ${error.message}`)
    } finally {
      exportingPDF.value = false
    }
  }
  
  async function loadResults() {
    if (!props.poll?.id) return
    
    loadingResults.value = true
    try {
      const results = await pollService.getPollResults(props.poll.id)
      processResults(results, props.poll)
    } catch (err) {
      emit('error', `Failed to load results: ${err.message}`)
    } finally {
      loadingResults.value = false
    }
  }
  
  function processResults(results, poll) {
    if (!results) {
      pollResults.value = { totalResponses: 0, userScores: [], questions: [] }
      return
    }
  
    let questionResults = results.questionResults || results.questions || []
    let userScores = results.userScores || results.scores || []
    let totalResponses = results.totalResponses || 0
  
    if (poll?.type === "quiz" && Array.isArray(userScores)) {
      userScores = userScores
        .map((score) => ({
          userName: score.userName || score.name || "Unknown",
          userEmail: score.userEmail || score.email || "No email",
          score: score.score || 0,
          totalQuestions: score.totalQuestions || questionResults.length || 0,
          percentage: score.percentage || Math.round((score.score / (score.totalQuestions || questionResults.length || 1)) * 100) || 0
        }))
        .sort((a, b) => b.percentage - a.percentage)
    }
  
    const processedQuestions = questionResults.map((question, qIndex) => {
      const options = question.options || question.results || []
      return {
        text: question.text || `Question ${qIndex + 1}`,
        totalResponses: question.totalResponses || 0,
        options: Array.isArray(options)
          ? options.map((option, oIndex) => ({
              text: option.text || `Option ${oIndex + 1}`,
              count: parseInt(option.count || 0),
              isCorrect: Boolean(option.isCorrect)
            }))
          : []
      }
    })
  
    if (totalResponses === 0 && processedQuestions.length > 0) {
      totalResponses = Math.max(...processedQuestions.map(q => q.totalResponses || 0))
    }
  
    pollResults.value = {
      totalResponses,
      userScores,
      questions: processedQuestions
    }
  }
  
  function startRealTimeUpdates() {
    if (!props.poll?.id) return
    stopRealTimeUpdates()
    
    pollService.startRealTimeResults(props.poll.id, (data) => {
      processResults(data, props.poll)
    })
  }
  
  function stopRealTimeUpdates() {
    if (props.poll?.id) {
      pollService.stopRealTimeResults(props.poll.id)
    }
  }
  
  function closeDialog() {
    stopRealTimeUpdates()
    isOpen.value = false
  }
  
  watch(() => props.modelValue, (newValue) => {
    if (newValue && props.poll) {
      loadResults()
      startRealTimeUpdates()
    } else {
      stopRealTimeUpdates()
    }
  })
  
  watch(() => props.poll, (newPoll) => {
    if (newPoll && props.modelValue) {
      loadResults()
      startRealTimeUpdates()
    }
  })
  </script>
  
  <style scoped>
  /* Live indicator */
  .live-indicator {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 12px;
    font-weight: bold;
  }
  
  .pulse-dot {
    width: 8px;
    height: 8px;
    background: #4CAF50;
    border-radius: 50%;
    animation: pulse 2s infinite;
  }
  
  @keyframes pulse {
    0% { opacity: 1; transform: scale(1); }
    50% { opacity: 0.5; transform: scale(1.2); }
    100% { opacity: 1; transform: scale(1); }
  }
  
  /* Stats and Export */
  .stats-row {
    display: flex;
    gap: 32px;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
  }
  
  .stat-item {
    text-align: center;
  }
  
  .stat-number {
    font-size: 2rem;
    font-weight: bold;
    line-height: 1;
  }
  
  .stat-label {
    font-size: 0.875rem;
    color: #666;
  }
  
  .export-buttons {
    display: flex;
    gap: 8px;
  }
  
  /* Leaderboard */
  .leaderboard {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  
  .leaderboard-item {
    display: flex;
    align-items: center;
    padding: 8px 16px;
    background: #f5f5f5;
    border-radius: 4px;
  }
  
  .rank {
    width: 32px;
    font-weight: bold;
  }
  
  .name {
    flex: 1;
  }
  
  .score {
    font-weight: bold;
  }
  
  /* Questions */
  .question-card {
    border: 1px solid #e0e0e0;
    border-radius: 8px;
    padding: 16px;
  }
  
  .question-header {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 16px;
  }
  
  .question-number {
    width: 24px;
    height: 24px;
    background: #333;
    color: white;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 12px;
    font-weight: bold;
  }
  
  .question-text {
    flex: 1;
    font-weight: 500;
  }
  
  .response-count {
    font-size: 0.875rem;
    color: #666;
  }
  
  /* Options with Horizontal Bars */
  .options-list {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  
  .option-row {
    display: flex;
    align-items: center;
    padding: 12px 16px;
    background: #f8f9fa;
    border-radius: 8px;
    border-left: 4px solid #ddd;
    transition: all 0.3s ease;
  }
  
  .option-row:hover {
    background: #e9ecef;
    border-left-color: #2196F3;
  }
  
  .option-left {
    flex: 1;
    min-width: 0;
  }
  
  .option-info {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  
  .option-label {
    width: 24px;
    height: 24px;
    background: #666;
    color: white;
    border-radius: 4px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 12px;
    font-weight: bold;
    flex-shrink: 0;
  }
  
  .option-text {
    flex: 1;
    font-weight: 500;
  }
  
  .correct-mark {
    color: #4CAF50;
    font-weight: bold;
    font-size: 18px;
  }
  
  .option-right {
    display: flex;
    align-items: center;
    gap: 16px;
    min-width: 200px;
  }
  
  /* Horizontal Bar Container */
  .bar-container {
    flex: 1;
    height: 24px;
    background: #e0e0e0;
    border-radius: 12px;
    overflow: hidden;
    position: relative;
  }
  
  .horizontal-bar {
    height: 100%;
    background: #2196F3;
    transition: width 0.8s ease-in-out;
    border-radius: 12px;
    position: relative;
  }
  
  .horizontal-bar::after {
    content: '';
    position: absolute;
    top: 0;
    right: -2px;
    width: 2px;
    height: 100%;
    background: rgba(255, 255, 255, 0.5);
    border-radius: 1px;
  }
  
  .correct-bar {
    background: linear-gradient(90deg, #4CAF50 0%, #66BB6A 100%);
  }
  
  .option-stats {
    display: flex;
    align-items: center;
    gap: 4px;
    min-width: 80px;
    justify-content: flex-end;
  }
  
  .count {
    font-weight: bold;
    font-size: 1.1rem;
    color: #333;
  }
  
  .percentage {
    font-size: 0.875rem;
    color: #666;
  }
  
  @media (max-width: 768px) {
    .stats-row {
      flex-direction: column;
      gap: 16px;
      align-items: stretch;
    }
    
    .export-buttons {
      justify-content: center;
    }
    
    .option-row {
      flex-direction: column;
      align-items: stretch;
      gap: 12px;
    }
    
    .option-right {
      min-width: auto;
    }
    
    .option-stats {
      justify-content: center;
    }
  }
  </style>