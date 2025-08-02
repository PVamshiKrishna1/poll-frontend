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
        <v-row class="mb-4 justify-space-between">
          <v-col>
            <h1 class="text-h5 font-weight-bold">Poll/Quiz</h1>
          </v-col>
          <v-col cols="auto">
            <v-btn color="primary" @click="showCreationOptions">Create New Poll/Quiz</v-btn>
          </v-col>
        </v-row>

        <!-- Creation Options Dialog -->
        <v-dialog v-model="creationOptionsDialog" max-width="500px">
          <v-card>
            <v-card-title class="font-weight-bold text-center">
              How would you like to create your poll/quiz?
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
                    <p class="text-caption mt-2">Generate poll/quiz from topic</p>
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

        <!-- AI Poll/Quiz Creation Dialog -->
        <v-dialog v-model="aiDialog" max-width="800px">
          <v-card>
            <v-card-title class="font-weight-bold">
              {{ aiType === 'quiz' ? 'Quiz' : 'Poll' }} Generator
            </v-card-title>
            <v-card-text>
              <!-- Type Selection for AI -->
              <v-row class="mb-4">
                <v-col cols="12">
                  <v-select
                      v-model="aiType"
                      :items="typeOptions"
                      item-title="title"
                      item-value="value"
                      label="Type"
                      dense
                      outlined
                    />

                </v-col>
              </v-row>

              <v-textarea
                v-model="aiInput"
                :label="aiType === 'quiz' 
                  ? 'Professor, what topic should this quiz assess your students on?' 
                  : 'Professor, what topic would you like your students to share their opinions on?'"
                :placeholder="aiType === 'quiz' 
                  ? 'e.g., Fundamentals of JavaScript, Causes of World War II, Photosynthesis process...' 
                  : 'e.g., Preferred learning methods, Favorite historical figure, Opinions on remote learning...'"
                outlined
                :disabled="aiLoading"
              ></v-textarea>

              <div v-if="generatedPoll" class="mt-4">
                <v-divider class="mb-4"></v-divider>
                <h3 class="mb-3">Generated {{ generatedPoll.type === 'quiz' ? 'Quiz' : 'Poll' }}:</h3>
                <v-card outlined class="pa-3">
                  <div class="d-flex align-center mb-2">
                    <h4>{{ generatedPoll.title }}</h4>
                    <v-chip small :color="generatedPoll.type === 'quiz' ? 'orange' : 'blue'" text-color="white" class="ml-2">
                      {{ generatedPoll.type === 'quiz' ? 'Quiz' : 'Poll' }}
                    </v-chip>
                  </div>
                  <p class="text-body-2 grey--text">{{ generatedPoll.description }}</p>
                  <div v-for="(question, qIndex) in generatedPoll.questions" :key="qIndex" class="mt-3">
                    <strong>{{ qIndex + 1 }}. {{ question.text }}</strong>
                    <div v-if="question.options" class="ml-4 mt-1">
                      <div v-for="(option, oIndex) in question.options" :key="oIndex" class="text-body-2 d-flex align-center">
                        <span>{{ String.fromCharCode(65 + oIndex) }}. {{ option }}</span>
                        <!-- Show correct answer indicator for quizzes -->
                        <v-icon 
                          v-if="generatedPoll.type === 'quiz' && isCorrectOption(question, oIndex, option)"
                          small color="success" class="ml-2"
                        >
                          mdi-check-circle
                        </v-icon>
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
                Generate {{ aiType === 'quiz' ? 'Quiz' : 'Poll' }}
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
                Use This {{ generatedPoll.type === 'quiz' ? 'Quiz' : 'Poll' }}
              </v-btn>
            </v-card-actions>
          </v-card>
        </v-dialog>

        <!-- AI Loading Overlay -->
        <v-overlay :value="aiLoading" opacity="0.8">
          <div class="text-center">
            <v-progress-circular indeterminate size="64" color="primary"></v-progress-circular>
            <div class="mt-4 text-h6 white--text">Wait, we are creating a {{ aiType === 'quiz' ? 'quiz' : 'poll' }} for you...</div>
          </div>
        </v-overlay>

        <!-- Active Polls/Quizzes -->
        <v-sheet class="section-block mb-8 pa-4" elevation="1">
          <h2 class="mb-4">Active Polls & Quizzes</h2>
          <v-row>
            <v-col v-for="(poll, i) in activePolls" :key="poll.id" cols="12" md="6">
              <v-card class="poll-card" elevation="2">
                <v-card-title class="text-h6 d-flex align-center">
                  {{ poll.title }}
                  <v-chip small :color="poll.type === 'quiz' ? 'orange' : 'blue'" text-color="white" class="ml-2">
                    {{ poll.type === 'quiz' ? 'Quiz' : 'Poll' }}
                  </v-chip>
                </v-card-title>
                <v-card-text>
                  <p class="text-body-2">{{ poll.description }}</p>
                  <p class="mt-2 text-body-2"><strong>Start:</strong> {{ formatDateTime(poll.startDateTime) }}</p>
                  <p class="text-body-2"><strong>Time per Question:</strong> {{ poll.timePerQuestion }}s</p>
                </v-card-text>
                <v-card-actions>
                  <v-btn small outlined @click="editPoll(poll, i)">
                    <v-icon small left>mdi-pencil</v-icon>
                    Edit
                  </v-btn>
                  <v-btn small outlined color="error" @click="deletePoll(poll.id, i)">
                    <v-icon small left>mdi-delete</v-icon>
                    Delete
                  </v-btn>
                  <v-btn small outlined color="grey" @click="archivePoll(poll.id, i)">
                    <v-icon small left>mdi-archive</v-icon>
                    Archive
                  </v-btn>
                  <v-btn small outlined color="success" @click="viewResults(poll)">
                    <v-icon small left>mdi-chart-bar</v-icon>
                    Results
                  </v-btn>
                </v-card-actions>
              </v-card>
            </v-col>
          </v-row>
          <div v-if="activePolls.length === 0" class="text-center text-body-1 grey--text">
            No active polls or quizzes. Create your first one!
          </div>
        </v-sheet>

        <!-- Archived Polls/Quizzes -->
        <v-sheet class="section-block pa-4" elevation="1">
          <h2 class="mb-4">Archived Polls & Quizzes</h2>
          <v-row>
            <v-col v-for="(poll, i) in archivedPolls" :key="poll.id" cols="12" md="6">
              <v-card class="poll-card" elevation="2">
                <v-card-title class="text-h6 d-flex align-center">
                  {{ poll.title }}
                  <v-chip small :color="poll.type === 'quiz' ? 'orange' : 'blue'" text-color="white" class="ml-2">
                    {{ poll.type === 'quiz' ? 'Quiz' : 'Poll' }}
                  </v-chip>
                </v-card-title>
                <v-card-text>
                  <p class="text-body-2">{{ poll.description }}</p>
                  <v-chip small color="grey" text-color="white">Closed</v-chip>
                </v-card-text>
                <v-card-actions>
                  <v-btn small outlined color="success" @click="viewResults(poll)">
                    <v-icon small left>mdi-chart-bar</v-icon>
                    View Results
                  </v-btn>
                </v-card-actions>
              </v-card>
            </v-col>
          </v-row>
          <div v-if="archivedPolls.length === 0" class="text-center text-body-1 grey--text">
            No archived polls or quizzes.
          </div>
        </v-sheet>

        <!-- Results Dialog -->
        <v-dialog v-model="resultsDialog" max-width="1200px" scrollable>
          <v-card>
            <v-card-title class="font-weight-bold d-flex align-center">
              Results for: {{ selectedPoll?.title }}
              <v-chip 
                v-if="selectedPoll" 
                small 
                :color="selectedPoll.type === 'quiz' ? 'orange' : 'blue'" 
                text-color="white" 
                class="ml-2"
              >
                {{ selectedPoll.type === 'quiz' ? 'Quiz' : 'Poll' }}
              </v-chip>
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

                <!-- Quiz Scores Section -->
                <div v-if="selectedPoll?.type === 'quiz' && pollResults.userScores && pollResults.userScores.length > 0" class="mb-6">
                  <v-divider class="mb-4"></v-divider>
                  <h3 class="mb-3">Quiz Scores & Rankings</h3>
                  <v-data-table
                    :headers="[
                      { text: 'Rank', value: 'rank', sortable: false },
                      { text: 'Student', value: 'userName' },
                      { text: 'Email', value: 'userEmail' },
                      { text: 'Score', value: 'score' },
                      { text: 'Percentage', value: 'percentage' }
                    ]"
                    :items="pollResults.userScores.map((score, index) => ({ ...score, rank: index + 1 }))"
                    :items-per-page="10"
                    class="elevation-1"
                  >
                    <template v-slot:item.percentage="{ item }">
                      <v-chip 
                        small 
                        :color="item.percentage >= 80 ? 'success' : item.percentage >= 60 ? 'warning' : 'error'"
                        text-color="white"
                      >
                        {{ item.percentage }}%
                      </v-chip>
                    </template>
                    <template v-slot:item.score="{ item }">
                      {{ item.score }}/{{ item.totalQuestions }}
                    </template>
                  </v-data-table>
                </div>

                <!-- Question Results -->
                <div v-for="(question, qIndex) in pollResults.questions" :key="qIndex" class="question-result mb-6">
                  <h3 class="mb-3">{{ qIndex + 1 }}. {{ question.text }}</h3>

                  <div class="mb-4">
                    <div v-for="(option, oIndex) in question.options" :key="oIndex" class="option-result mb-3">
                      <div class="d-flex justify-space-between align-center mb-1">
                        <span class="font-weight-medium d-flex align-center">
                          {{ String.fromCharCode(65 + oIndex) }}. {{ option.text }}
                          <!-- Show correct answer indicator for quizzes -->
                          <v-icon 
                            v-if="selectedPoll?.type === 'quiz' && option.isCorrect" 
                            small color="success" class="ml-2"
                          >
                            mdi-check-circle
                          </v-icon>
                        </span>
                        <span class="font-weight-bold">{{ option.count }} responses</span>
                      </div>
                      <v-progress-linear
                        :value="(option.count / Math.max(question.totalResponses, 1)) * 100"
                        :color="selectedPoll?.type === 'quiz' && option.isCorrect ? 'success' : getBarColor(oIndex)"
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
                <p>No results available for this {{ selectedPoll?.type === 'quiz' ? 'quiz' : 'poll' }}.</p>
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
              <v-toolbar-title>{{ editIndex >= 0 ? 'Edit ' + (currentPoll.type === 'quiz' ? 'Quiz' : 'Poll') : 'Create New Poll/Quiz' }}</v-toolbar-title>
              <v-spacer></v-spacer>
              <v-btn icon @click="closeDialog">
                <v-icon>mdi-close</v-icon>
              </v-btn>
            </v-toolbar>

            <v-card-text class="pa-6">
              <v-row>
                <v-col cols="12" md="8">
                  <!-- Type Selector -->
                  <v-row class="mb-4">
                    <v-col cols="12" md="6">
                      <v-select
                        v-model="currentPoll.type"
                        :items="typeOptions"
                        item-text="text"
                        item-value="value"
                        label="Type"
                        outlined
                        :disabled="editIndex >= 0"
                      ></v-select>
                    </v-col>
                  </v-row>

                  <v-text-field
                    v-model="currentPoll.title"
                    label="Title"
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
                        :items="visibilityOptions"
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
                    :label="'Anonymous Responses' + (currentPoll.type === 'quiz' ? ' (Not recommended for quizzes)' : '')"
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
                  :items="questionTypes"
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
                        <v-icon>mdi-plus</v-icon>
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
                      :color="currentPoll.type === 'quiz' && newQuestion.correctAnswerIndex === i ? 'success' : 'primary'"
                      text-color="white"
                      @click="currentPoll.type === 'quiz' && setCorrectAnswer(i)"
                    >
                      {{ String.fromCharCode(65 + i) }}. {{ option }}
                      <v-icon v-if="currentPoll.type === 'quiz' && newQuestion.correctAnswerIndex === i" small class="ml-1">
                        mdi-check
                      </v-icon>
                    </v-chip>
                  </div>

                  <!-- Correct Answer Selection for Quiz Multiple Choice -->
                  <div v-if="currentPoll.type === 'quiz' && newQuestion.options && newQuestion.options.length > 0" class="mt-3">
                    <v-select
                      v-model="newQuestion.correctAnswerIndex"
                      :items="getCorrectAnswerOptions(newQuestion.options)"
                      item-text="text"
                      item-value="value"
                      label="Select Correct Answer"
                      outlined
                      dense
                    ></v-select>
                  </div>
                </div>

                <!-- True/False Correct Answer for Quiz -->
                <div v-if="newQuestion.type === 'True/False' && currentPoll.type === 'quiz'" class="mt-3">
                  <v-select
                    v-model="newQuestion.correctAnswer"
                    :items="trueFalseOptions"
                    label="Correct Answer"
                    outlined
                    dense
                  ></v-select>
                </div>

                <v-btn
                  color="primary"
                  @click="addQuestion"
                  :disabled="!canAddQuestion"
                  class="mt-2"
                >
                  <v-icon left>mdi-plus</v-icon>
                  Add Question
                </v-btn>
              </v-card>

              <!-- Existing Questions -->
              <div v-if="currentPoll.questions && currentPoll.questions.length > 0">
                <h4 class="mb-3">{{ currentPoll.type === 'quiz' ? 'Quiz' : 'Poll' }} Questions ({{ currentPoll.questions.length }})</h4>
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
                              <v-icon small>mdi-delete</v-icon>
                            </v-btn>
                          </div>
                          <v-btn small outlined @click="addQuestionOption(i)">
                            <v-icon small left>mdi-plus</v-icon>
                            Add Option
                          </v-btn>

                          <!-- Correct Answer Selection for Quiz Multiple Choice -->
                          <div v-if="currentPoll.type === 'quiz'" class="mt-3">
                            <v-select
                              v-model="q.correctAnswerIndex"
                              :items="getCorrectAnswerOptions(q.options)"
                              item-text="text"
                              item-value="value"
                              label="Select Correct Answer"
                              outlined
                              dense
                            ></v-select>
                          </div>
                        </div>

                        <!-- True/False Correct Answer for Quiz -->
                        <div v-if="q.type === 'True/False' && currentPoll.type === 'quiz'" class="mt-3">
                          <v-select
                              v-model="q.correctAnswerIndex"
                              :items="getCorrectAnswerOptions(q.options)"
                              item-text="text"
                              item-value="value"
                              label="Select Correct Answer"
                              outlined
                              dense
                            ></v-select>
                        </div>
                      </div>

                      <div v-else>
                        <p class="font-weight-medium mb-2">{{ q.text }}</p>
                        <div v-if="q.options && q.options.length">
                          <div v-for="(opt, j) in q.options" :key="j" class="text-body-2 ml-4 d-flex align-center">
                            {{ String.fromCharCode(65 + j) }}. {{ opt }}
                            <!-- Show correct answer indicator for quizzes -->
                            <v-icon 
                              v-if="currentPoll.type === 'quiz' && isCorrectQuestionOption(q, j, opt)"
                              small color="success" class="ml-2"
                            >
                              mdi-check-circle
                            </v-icon>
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
                        <v-icon small>mdi-check</v-icon>
                      </v-btn>
                      <v-btn
                        v-else
                        icon
                        small
                        @click="editingQuestion = i"
                        color="primary"
                      >
                        <v-icon small>mdi-pencil</v-icon>
                      </v-btn>
                      <v-btn icon small @click="removeQuestion(i)" color="error">
                        <v-icon small>mdi-delete</v-icon>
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
                :disabled="!canSavePoll || saving"
                :loading="saving"
              >
                {{ editIndex >= 0 ? 'Update ' + (currentPoll.type === 'quiz' ? 'Quiz' : 'Poll') : 'Create ' + (currentPoll.type === 'quiz' ? 'Quiz' : 'Poll') }}
              </v-btn>
            </v-card-actions>
          </v-card>
        </v-dialog>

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
            <v-btn text v-bind="attrs" @click="successSnackbar = false">Close</v-btn>
          </template>
        </v-snackbar>
      </v-container>
    </v-main>
  </v-app>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import pollService from '../services/PollServices'
import classService from '../services/ClassServices'

// Router setup
const router = useRouter()
const drawer = ref(false)

// Navigation function with router
function navigateTo(view) {
  drawer.value = false
  
  if (view === 'class-management') {
    router.push({ name: 'classManagement' }) // Adjust route name as needed
  }
  // Current view is poll-quiz, no navigation needed
}

// Poll-related reactive variables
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
const aiType = ref('poll') // Track AI generation type

// Classes for dropdown (minimal class data needed)
const classes = ref([])

// Initialize reactive variables properly
const currentPoll = ref({
  title: '',
  description: '',
  type: 'poll', // Default type
  visibility: 'All Participants',
  password: '',
  startDate: '',
  startTime: '',
  startDateTime: '',
  timePerQuestion: 30,
  anonymous: false,
  questions: []
})

const newQuestion = ref({ 
  text: '', 
  type: '', 
  options: [],
  correctAnswerIndex: null, // For quiz multiple choice
  correctAnswer: null // For quiz true/false
})
const newOption = ref('')

// Fixed dropdown options arrays
const typeOptions = [
  { title: "Poll (Opinion/Preference)", value: "poll" },
  { title: "Quiz (Knowledge Test)", value: "quiz" }
]

const questionTypes = ['Multiple Choice', 'True/False']
const trueFalseOptions = ['True', 'False']

// Computed properties
const classNames = computed(() => classes.value.map(cls => cls.name))
const visibilityOptions = computed(() => ['All Participants', ...classNames.value])
const activePolls = computed(() => polls.value.filter(p => p.status !== 'Closed'))
const archivedPolls = computed(() => polls.value.filter(p => p.status === 'Closed'))

function getCorrectAnswerOptions(options) {
  if (!options || !Array.isArray(options)) return []
  
  return options.map((opt, idx) => {
    // Handle both string and object formats
    let optionText = opt
    if (typeof opt === 'object' && opt !== null) {
      optionText = opt.text || opt.option || opt.answer || String(opt)
    }
    
    return { 
      text: `${String.fromCharCode(65 + idx)}. ${optionText}`, 
      value: idx 
    }
  })
}
// Helper function to check if an option is correct in generated poll preview
function isCorrectOption(question, optionIndex, optionText) {
  if (question.type === 'Multiple Choice') {
    return question.correctAnswerIndex === optionIndex
  }
  if (question.type === 'True/False') {
    return question.correctAnswer === optionText
  }
  return false
}

// Helper function to check if an option is correct in question display
function isCorrectQuestionOption(question, optionIndex, optionText) {
  if (question.type === 'Multiple Choice') {
    return question.correctAnswerIndex === optionIndex
  }
  if (question.type === 'True/False') {
    return question.correctAnswer === optionText
  }
  return false
}

// Validation computed properties
const canAddQuestion = computed(() => {
  if (!newQuestion.value.text || !newQuestion.value.type) return false
  
  if (newQuestion.value.type === 'Multiple Choice') {
    if (!newQuestion.value.options || newQuestion.value.options.length < 2) return false
    // For quiz, require correct answer
    if (currentPoll.value.type === 'quiz' && newQuestion.value.correctAnswerIndex === null) return false
  }
  
  if (newQuestion.value.type === 'True/False') {
    // For quiz, require correct answer
    if (currentPoll.value.type === 'quiz' && !newQuestion.value.correctAnswer) return false
  }
  
  return true
})


// Utility functions
function showError(msg) {
  errorMessage.value = msg
  errorSnackbar.value = true
}

function showSuccess(msg) {
  successMessage.value = msg
  successSnackbar.value = true
}

// Poll creation dialog functions
function showCreationOptions() {
  creationOptionsDialog.value = true
}

function openAIDialog() {
  creationOptionsDialog.value = false
  aiType.value = 'poll' // Reset to default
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
  aiType.value = 'poll'
}

// AI Poll/Quiz generation functions
async function generatePoll() {
  if (!aiInput.value.trim()) return

  aiLoading.value = true
  try {
    const data = await pollService.generatePollWithAI(aiInput.value.trim(), aiType.value)

    if (data.success && data.poll) {
      // Ensure the generated poll has the correct structure
      const poll = data.poll
      
      // Process questions to ensure correct answer data is properly set
      if (poll.questions && Array.isArray(poll.questions)) {
        poll.questions = poll.questions.map(q => {
          const question = { ...q }
          
          // For True/False questions, ensure options array exists
          if (question.type === 'True/False' && (!question.options || question.options.length === 0)) {
            question.options = ['True', 'False']
          }
          
          // Ensure correct answer data is properly formatted
          if (poll.type === 'quiz') {
            if (question.type === 'Multiple Choice' && question.correctAnswerIndex === undefined) {
              // Try to find correct answer from other fields
              if (question.correctAnswer !== undefined) {
                const correctIndex = question.options?.indexOf(question.correctAnswer)
                if (correctIndex >= 0) {
                  question.correctAnswerIndex = correctIndex
                }
              }
            }
          }
          
          return question
        })
      }
      
      generatedPoll.value = poll
      showSuccess(`${aiType.value === 'quiz' ? 'Quiz' : 'Poll'} generated successfully!`)
    } else {
      showError(data.message || `Failed to generate ${aiType.value}. Please try a different topic.`)
    }
  } catch (error) {
    console.error('AI API Error:', error)
    showError(`Failed to generate ${aiType.value}. Please try again.`)
  } finally {
    aiLoading.value = false
  }
}

async function regeneratePoll() {
  if (!aiInput.value.trim()) return

  aiLoading.value = true
  generatedPoll.value = null

  try {
    const data = await pollService.generatePollWithAI(aiInput.value.trim(), aiType.value)

    if (data.success && data.poll) {
      // Apply same processing as generatePoll
      const poll = data.poll
      
      if (poll.questions && Array.isArray(poll.questions)) {
        poll.questions = poll.questions.map(q => {
          const question = { ...q }
          
          if (question.type === 'True/False' && (!question.options || question.options.length === 0)) {
            question.options = ['True', 'False']
          }
          
          if (poll.type === 'quiz') {
            if (question.type === 'Multiple Choice' && question.correctAnswerIndex === undefined) {
              if (question.correctAnswer !== undefined) {
                const correctIndex = question.options?.indexOf(question.correctAnswer)
                if (correctIndex >= 0) {
                  question.correctAnswerIndex = correctIndex
                }
              }
            }
          }
          
          return question
        })
      }
      
      generatedPoll.value = poll
      showSuccess(`${aiType.value === 'quiz' ? 'Quiz' : 'Poll'} regenerated successfully!`)
    } else {
      showError(data.message || `Failed to regenerate ${aiType.value}. Please try a different topic.`)
    }
  } catch (error) {
    console.error('AI API Error:', error)
    showError(`Failed to regenerate ${aiType.value}. Please try again.`)
  } finally {
    aiLoading.value = false
  }
}

function useGeneratedPoll() {
  if (!generatedPoll.value) return

  currentPoll.value = {
    title: generatedPoll.value.title,
    description: generatedPoll.value.description,
    type: generatedPoll.value.type, // Use generated type
    visibility: 'All Participants',
    password: '',
    startDateTime: '',
    timePerQuestion: 30,
    anonymous: false,
    questions: generatedPoll.value.questions.map(q => ({
      text: q.text,
      type: q.type,
      options: [...(q.options || [])],
      correctAnswerIndex: q.correctAnswerIndex, // Include correct answer data
      correctAnswer: q.correctAnswer // Include correct answer data
    }))
  }

  closeAIDialog()
  editIndex.value = -1
  dialog.value = true

  showSuccess(`AI-generated ${generatedPoll.value.type} loaded! You can now review and modify before saving.`)
}

// Poll CRUD functions
async function loadPolls() {
  loading.value = true
  try {
    const user = JSON.parse(localStorage.getItem('user'))
    const res = await pollService.getPollsByUser(user.email)
    // Ensure all polls have a type field for backward compatibility
    polls.value = res.map(poll => ({
      ...poll,
      type: poll.type || 'poll' // Default to poll if type is missing
    }))
  } catch (err) {
    showError('Failed to load polls')
  } finally {
    loading.value = false
  }
}



// Load minimal class data for dropdown
async function loadClassNames() {
  try {
    const classData = await classService.getClasses()
    classes.value = classData
  } catch (err) {
    console.error('Failed to load class names:', err)
    // Don't show error for this as it's not critical
  }
}


function normalizeQuestions(poll) {
  if (!poll.questions || !Array.isArray(poll.questions)) {
    return []
  }

  return poll.questions.map(q => {
    // First, normalize options - handle both string and object formats
    let options = []
    if (Array.isArray(q.options)) {
      options = q.options.map(opt => {
        if (typeof opt === 'string') {
          return opt
        } else if (typeof opt === 'object' && opt !== null) {
          // Handle different object structures from backend
          return opt.text || opt.option || opt.answer || opt.optionText || String(opt)
        }
        return String(opt)
      })
    }

    // For True/False questions, ensure we have the right options
    if (q.type === 'True/False' && options.length === 0) {
      options = ['True', 'False']
    }

    let correctAnswerIndex = null
    let correctAnswer = null

    if (poll.type === 'quiz') {
      if (q.type === 'Multiple Choice') {
        // Try multiple possible fields for correct answer index
        if (typeof q.correctAnswerIndex === 'number' && q.correctAnswerIndex >= 0) {
          correctAnswerIndex = q.correctAnswerIndex
        } else if (typeof q.correct_answer_index === 'number' && q.correct_answer_index >= 0) {
          correctAnswerIndex = q.correct_answer_index
        } else if (typeof q.correctAnswer === 'string' && options.includes(q.correctAnswer)) {
          correctAnswerIndex = options.indexOf(q.correctAnswer)
        } else if (typeof q.correct_answer === 'string' && options.includes(q.correct_answer)) {
          correctAnswerIndex = options.indexOf(q.correct_answer)
        }
        // Handle object format from backend API
        else if (typeof q.correctAnswer === 'object' && q.correctAnswer !== null) {
          if (typeof q.correctAnswer.value === 'number') {
            correctAnswerIndex = q.correctAnswer.value
          } else if (typeof q.correctAnswer.text === 'string') {
            correctAnswerIndex = options.indexOf(q.correctAnswer.text)
          }
        }

        // Set correctAnswer text for consistency
        if (correctAnswerIndex !== null && correctAnswerIndex >= 0 && correctAnswerIndex < options.length) {
          correctAnswer = options[correctAnswerIndex]
        }
      } else if (q.type === 'True/False') {
        // Try multiple possible fields for True/False correct answer
        if (q.correctAnswer === 'True' || q.correctAnswer === 'False') {
          correctAnswer = q.correctAnswer
        } else if (q.correct_answer === 'True' || q.correct_answer === 'False') {
          correctAnswer = q.correct_answer
        } else if (typeof q.correctAnswer === 'boolean') {
          correctAnswer = q.correctAnswer ? 'True' : 'False'
        } else if (typeof q.correct_answer === 'boolean') {
          correctAnswer = q.correct_answer ? 'True' : 'False'
        }
        // Handle object format from backend API
        else if (typeof q.correctAnswer === 'object' && q.correctAnswer !== null) {
          if (q.correctAnswer.text === 'True' || q.correctAnswer.text === 'False') {
            correctAnswer = q.correctAnswer.text
          } else if (typeof q.correctAnswer.value === 'boolean') {
            correctAnswer = q.correctAnswer.value ? 'True' : 'False'
          }
        }
      }
    }

    return {
      text: q.text || q.questionText || q.question || '',
      type: q.type || 'Multiple Choice',
      options: options,
      correctAnswerIndex: correctAnswerIndex,
      correctAnswer: correctAnswer
    }
  })
}



function openDialog(poll = null, idx = -1) {
  editingQuestion.value = -1

  if (poll) {
    // Use editPoll function for consistency
    editPoll(poll, idx)
    return
  }

  // Create new poll case
  editIndex.value = -1
  Object.assign(currentPoll.value, {
    title: '',
    description: '',
    type: 'poll',
    visibility: 'All Participants',
    password: '',
    startDate: '',
    startTime: '',
    startDateTime: '',
    timePerQuestion: 30,
    anonymous: false,
    questions: []
  })

  dialog.value = true
}


async function savePoll() {
  if (!canSavePoll.value) {
    if (currentPoll.value.type === 'quiz') {
      return showError('Title, at least one question, and correct answers for all questions are required for quizzes')
    }
    return showError('Title and at least one question required')
  }

  saving.value = true
  try {
    // Prepare poll data for saving with proper datetime handling
    const pollData = {
      ...currentPoll.value,
      questions: currentPoll.value.questions.map(q => {
        const questionData = {
          text: q.text,
          type: q.type,
          options: [...(q.options || [])]
        }

        // Include correct answer data for quizzes
        if (currentPoll.value.type === 'quiz') {
          if (q.type === 'Multiple Choice' && typeof q.correctAnswerIndex === 'number') {
            questionData.correctAnswerIndex = q.correctAnswerIndex
            questionData.correct_answer_index = q.correctAnswerIndex // Backend compatibility
            questionData.correctAnswer = q.options[q.correctAnswerIndex]
            questionData.correct_answer = q.options[q.correctAnswerIndex]
          } else if (q.type === 'True/False' && q.correctAnswer) {
            questionData.correctAnswer = q.correctAnswer
            questionData.correct_answer = q.correctAnswer // Backend compatibility
          }
        }

        return questionData
      })
    }

    if (editIndex.value >= 0) {
      const id = polls.value[editIndex.value].id
      await pollService.updatePoll(id, pollData)
      showSuccess(`${currentPoll.value.type === 'quiz' ? 'Quiz' : 'Poll'} updated successfully`)
    } else {
      await pollService.addPoll(pollData)
      showSuccess(`${currentPoll.value.type === 'quiz' ? 'Quiz' : 'Poll'} created successfully`)
    }

    await loadPolls()
    dialog.value = false
  } catch (err) {
    showError(err.response?.data?.message || err.message || 'Save failed')
  } finally {
    saving.value = false
  }
}

const canSavePoll = computed(() => {
  if (!currentPoll.value.title || !currentPoll.value.questions || currentPoll.value.questions.length === 0) {
    return false
  }
  
  // For quizzes, validate that all questions have correct answers
  if (currentPoll.value.type === 'quiz') {
    const isValid = currentPoll.value.questions.every(q => {
      console.log(`Validating question: "${q.text}"`, {
        type: q.type,
        correctAnswerIndex: q.correctAnswerIndex,
        correctAnswer: q.correctAnswer,
        optionsLength: q.options?.length
      })
      
      if (q.type === 'Multiple Choice') {
        const isValidIndex = typeof q.correctAnswerIndex === 'number' && 
                           q.correctAnswerIndex >= 0 && 
                           q.correctAnswerIndex < (q.options?.length || 0)
        console.log('Multiple choice validation:', isValidIndex)
        return isValidIndex
      }
      if (q.type === 'True/False') {
        const isValidAnswer = q.correctAnswer === 'True' || q.correctAnswer === 'False'
        console.log('True/False validation:', isValidAnswer)
        return isValidAnswer
      }
      return true
    })
    
    console.log('Overall quiz validation:', isValid)
    return isValid
  }
  
  return true
})


function debugCorrectAnswerDropdown(question) {
  console.log('Question for dropdown:', question)
  console.log('Options:', question.options)
  console.log('Current correctAnswerIndex:', question.correctAnswerIndex)
  console.log('Dropdown options:', getCorrectAnswerOptions(question.options))
  return getCorrectAnswerOptions(question.options)
}

async function deletePoll(id) {
  const poll = polls.value.find(p => p.id === id)
  const type = poll?.type === 'quiz' ? 'quiz' : 'poll'
  
  if (!confirm(`Are you sure you want to delete this ${type}?`)) return
  try {
    await pollService.deletePoll(id)
    showSuccess(`${type === 'quiz' ? 'Quiz' : 'Poll'} deleted successfully`)
    await loadPolls()
  } catch {
    showError('Delete failed')
  }
}

async function archivePoll(id) {
  const poll = polls.value.find(p => p.id === id)
  const type = poll?.type === 'quiz' ? 'quiz' : 'poll'
  
  if (!confirm(`Are you sure you want to archive this ${type}?`)) return
  try {
    await pollService.archivePoll(id)
    showSuccess(`${type === 'quiz' ? 'Quiz' : 'Poll'} archived successfully`)
    await loadPolls()
  } catch {
    showError('Archive failed')
  }
}

function editPoll(poll, idx) {
  if (!poll) return

  editIndex.value = idx
  editingQuestion.value = -1
  
  // Create a deep clone to avoid modifying original
  const clonedPoll = JSON.parse(JSON.stringify(poll))

  // Parse startDateTime to get date and time components
  let startDate = ''
  let startTime = ''
  
  if (clonedPoll.startDateTime) {
    const dateTime = new Date(clonedPoll.startDateTime)
    if (!isNaN(dateTime.getTime())) {
      startDate = dateTime.toISOString().split('T')[0]
      startTime = dateTime.toTimeString().split(' ')[0].substring(0, 5)
    }
  }

  // Normalize questions with improved handling
  const normalizedQuestions = normalizeQuestions(clonedPoll)

  // Set the current poll with all necessary fields
  currentPoll.value = {
    id: clonedPoll.id,
    title: clonedPoll.title || '',
    description: clonedPoll.description || '',
    type: clonedPoll.type || 'poll',
    visibility: clonedPoll.visibility || 'All Participants',
    password: clonedPoll.password || '',
    startDate: startDate,
    startTime: startTime,
    startDateTime: clonedPoll.startDateTime || '',
    timePerQuestion: clonedPoll.timePerQuestion || 30,
    anonymous: clonedPoll.anonymous || false,
    questions: normalizedQuestions
  }

  console.log('Editing poll - normalized questions:', normalizedQuestions)
  
  dialog.value = true
}

function closeDialog() {
  dialog.value = false
  editIndex.value = -1
  editingQuestion.value = -1
  Object.assign(currentPoll.value, {
    title: '',
    description: '',
    type: 'poll', // Reset to default
    visibility: 'All Participants',
    password: '',
    startDateTime: '',
    timePerQuestion: 30,
    anonymous: false,
    questions: []
  })
}

// Question management functions
function addOption() {
  if (newOption.value.trim()) {
    if (!newQuestion.value.options) {
      newQuestion.value.options = []
    }
    newQuestion.value.options.push(newOption.value.trim())
    newOption.value = ''
  }
}

function removeOption(i) {
  if (!newQuestion.value.options) return
  
  newQuestion.value.options.splice(i, 1)
  // Reset correct answer if it was the removed option
  if (newQuestion.value.correctAnswerIndex === i) {
    newQuestion.value.correctAnswerIndex = null
  } else if (newQuestion.value.correctAnswerIndex > i) {
    newQuestion.value.correctAnswerIndex--
  }
}

// Set correct answer for multiple choice during creation
function setCorrectAnswer(index) {
  if (currentPoll.value.type === 'quiz') {
    newQuestion.value.correctAnswerIndex = index
  }
}

function resetNewQuestion() {
  newQuestion.value = { 
    text: '', 
    type: '', 
    options: [],
    correctAnswerIndex: null,
    correctAnswer: null
  }
}

function addQuestion() {
  if (!currentPoll.value.questions) {
    currentPoll.value.questions = []
  }
  
  if (!canAddQuestion.value) {
    if (currentPoll.value.type === 'quiz') {
      showError('Question text, type, options, and correct answer are required for quiz questions')
    } else {
      showError('Question text and type are required')
    }
    return
  }

  const questionData = {
    text: newQuestion.value.text,
    type: newQuestion.value.type,
    options: [...(newQuestion.value.options || [])]
  }

  // For True/False questions, ensure options are set
  if (questionData.type === 'True/False' && (!questionData.options || questionData.options.length === 0)) {
    questionData.options = ['True', 'False']
  }

  // Add correct answer data for quizzes
  if (currentPoll.value.type === 'quiz') {
    if (newQuestion.value.type === 'Multiple Choice') {
      questionData.correctAnswerIndex = newQuestion.value.correctAnswerIndex
    } else if (newQuestion.value.type === 'True/False') {
      questionData.correctAnswer = newQuestion.value.correctAnswer
    }
  }

  currentPoll.value.questions.push(questionData)
  
  // Reset form
  resetNewQuestion()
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
  const question = currentPoll.value.questions[questionIndex]
  question.options.splice(optionIndex, 1)
  
  // Reset correct answer if it was the removed option
  if (question.correctAnswerIndex === optionIndex) {
    question.correctAnswerIndex = null
  } else if (question.correctAnswerIndex > optionIndex) {
    question.correctAnswerIndex--
  }
}

async function viewResults(poll) {
    selectedPoll.value = poll
    resultsDialog.value = true
    loadingResults.value = true
    startAutoRefresh()
    
    try {
        const results = await pollService.getPollResults(poll.id)
        console.log('Raw results from API:', results) // Debug log

        if (!results) {
            throw new Error('No results returned from API')
        }

        // Handle different possible response structures
        let questionResults = results.questionResults || results.questions || []
        let userScores = results.userScores || results.scores || []
        let totalResponses = results.totalResponses || 0

        // If questionResults is empty but we have other data, try to extract it
        if (!Array.isArray(questionResults) || questionResults.length === 0) {
            console.warn('No questionResults found, checking alternative structures')
            questionResults = []
        }

        // Ensure userScores is properly formatted for quiz results
        if (poll.type === 'quiz' && Array.isArray(userScores)) {
            userScores = userScores.map((score, index) => ({
                userName: score.userName || score.name || score.user_name || 'Unknown Student',
                userEmail: score.userEmail || score.email || score.user_email || 'unknown@email.com',
                score: score.score || score.correct_answers || 0,
                totalQuestions: score.totalQuestions || score.total_questions || questionResults.length,
                percentage: score.percentage || (score.total_questions > 0 ? 
                    Math.round((score.score / score.total_questions) * 100) : 0),
                rank: index + 1
            }))
        }

        // Process question results with better error handling
        const processedQuestions = questionResults.map((question, qIndex) => {
            const options = question.options || question.results || question.answers || []
            
            return {
                text: question.text || question.questionText || question.question || `Question ${qIndex + 1}`,
                totalResponses: question.totalResponses || question.total_responses || 0,
                options: Array.isArray(options) ? options.map((option, oIndex) => ({
                    text: option.text || option.optionText || option.answer || option.option || `Option ${oIndex + 1}`,
                    count: parseInt(option.count || option.responseCount || option.responses || 0),
                    isCorrect: Boolean(option.isCorrect || option.is_correct || false)
                })) : []
            }
        })

        // Update total responses if not provided
        if (totalResponses === 0 && processedQuestions.length > 0) {
            totalResponses = Math.max(...processedQuestions.map(q => q.totalResponses || 0))
        }

        pollResults.value = {
            totalResponses: totalResponses,
            type: results.type || poll.type || 'poll',
            userScores: userScores,
            questions: processedQuestions
        }

        console.log('Processed poll results:', pollResults.value) // Debug log

    } catch (err) {
        console.error('Failed to load results:', err)
        showError(`Failed to load results: ${err.message}`)
        pollResults.value = {
            totalResponses: 0,
            type: poll.type || 'poll',
            userScores: [],
            questions: []
        }
    } finally {
        loadingResults.value = false
    }
}

function startAutoRefresh() {
    stopAutoRefresh()
    refreshInterval.value = setInterval(async () => {
        if (!selectedPoll.value || loadingResults.value) return
        
        try {
            const results = await pollService.getPollResults(selectedPoll.value.id)
            
            if (!results) return

            let questionResults = results.questionResults || results.questions || []
            let userScores = results.userScores || results.scores || []
            let totalResponses = results.totalResponses || 0

            // Process userScores for quiz results
            if (selectedPoll.value.type === 'quiz' && Array.isArray(userScores)) {
                userScores = userScores.map((score, index) => ({
                    userName: score.userName || score.name || score.user_name || 'Unknown Student',
                    userEmail: score.userEmail || score.email || score.user_email || 'unknown@email.com',
                    score: score.score || score.correct_answers || 0,
                    totalQuestions: score.totalQuestions || score.total_questions || questionResults.length,
                    percentage: score.percentage || (score.total_questions > 0 ? 
                        Math.round((score.score / score.total_questions) * 100) : 0),
                    rank: index + 1
                }))
            }

            const processedQuestions = questionResults.map((question, qIndex) => {
                const options = question.options || question.results || question.answers || []
                
                return {
                    text: question.text || question.questionText || question.question || `Question ${qIndex + 1}`,
                    totalResponses: question.totalResponses || question.total_responses || 0,
                    options: Array.isArray(options) ? options.map((option, oIndex) => ({
                        text: option.text || option.optionText || option.answer || option.option || `Option ${oIndex + 1}`,
                        count: parseInt(option.count || option.responseCount || option.responses || 0),
                        isCorrect: Boolean(option.isCorrect || option.is_correct || false)
                    })) : []
                }
            })

            if (totalResponses === 0 && processedQuestions.length > 0) {
                totalResponses = Math.max(...processedQuestions.map(q => q.totalResponses || 0))
            }
            if (processedQuestions.length > 0 || userScores.length > 0) {
                pollResults.value = {
                    totalResponses: totalResponses,
                    type: results.type || selectedPoll.value.type || 'poll',
                    userScores: userScores,
                    questions: processedQuestions
                }
            }
        } catch (err) {
            console.error('Failed to refresh results:', err)
        }
    }, 3000) 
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

// Lifecycle
onMounted(() => {
  loadPolls()
  loadClassNames()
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
