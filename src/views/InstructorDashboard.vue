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
                v-if="!generatedPoll"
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
            <div class="mt-4 text-h6 white--text">
              Hang tight! Our AI is generating your {{ aiType === 'quiz' ? 'quiz' : 'poll' }}...
            </div>
            <div class="white--text text-body-2 mt-2">
              This might take a few seconds as we get it from the model.
            </div>
          </div>
        </v-overlay>

        <!-- Confirmation Dialog -->
        <v-dialog v-model="confirmDialog.show" max-width="400px">
          <v-card>
            <v-card-title class="font-weight-bold">
              {{ confirmDialog.title }}
            </v-card-title>
            <v-card-text>
              {{ confirmDialog.message }}
            </v-card-text>
            <v-card-actions>
              <v-spacer></v-spacer>
              <v-btn @click="confirmDialog.show = false">Cancel</v-btn>
              <v-btn 
                :color="confirmDialog.confirmColor || 'primary'" 
                @click="confirmAction"
              >
                {{ confirmDialog.confirmText || 'OK' }}
              </v-btn>
            </v-card-actions>
          </v-card>
        </v-dialog>

        <!-- Loading Overlay -->
        <v-overlay v-model="refreshing" class="align-center justify-center">
          <v-progress-circular
            indeterminate
            size="64"
            color="primary"
          />
          <p class="mt-4">Refreshing data...</p>
        </v-overlay>

        <!-- Active Polls/Quizzes -->
        <v-sheet class="section-block mb-8 pa-4" elevation="1">
          <div class="d-flex align-center justify-space-between mb-4">
            <h2>Active Polls & Quizzes</h2>
          </div>
          
          <!-- Search and Filter Bar -->
          <div class="mb-4">
            <v-row align="center">
              <v-col cols="12" md="6">
                <v-text-field
                  v-model="searchQuery"
                  placeholder="Search polls and quizzes..."
                  prepend-inner-icon="mdi-magnify"
                  outlined
                  dense
                  clearable
                  hide-details
                ></v-text-field>
              </v-col>
              <v-col cols="12" md="3">
                <v-select
                  v-model="filterType"
                  :items="filterOptions"
                  item-title="text"
                  item-value="value"
                  label="Filter by Type"
                  outlined
                  dense
                  hide-details
                ></v-select>
              </v-col>
              <v-col cols="12" md="3">
                <v-select
                  v-model="sortBy"
                  :items="sortOptions"
                  item-title="text"
                  item-value="value"
                  label="Sort by"
                  outlined
                  dense
                  hide-details
                ></v-select>
              </v-col>
            </v-row>
          </div>

          <!-- Bulk Actions Bar -->
          <div v-if="selectedPolls.length > 0" class="mb-4">
            <v-alert type="info" dense>
              <v-row align="center">
                <v-col>
                  <strong>{{ selectedPolls.length }}</strong> item(s) selected
                </v-col>
                <v-col cols="auto">
                  <v-btn-toggle v-model="bulkAction" mandatory dense>
                    <v-btn small @click="bulkArchivePolls" color="orange">
                      <v-icon left small>mdi-archive</v-icon>
                      Archive
                    </v-btn>
                    <v-btn small @click="bulkDeletePolls" color="error">
                      <v-icon left small>mdi-delete</v-icon>
                      Delete
                    </v-btn>
                  </v-btn-toggle>
                  <v-btn small text @click="clearSelection">
                    <v-icon small>mdi-close</v-icon>
                    Clear
                  </v-btn>
                </v-col>
              </v-row>
            </v-alert>
          </div>

          <!-- Select All Option -->
          <div class="mb-3" v-if="activePolls.length > 0">
            <v-checkbox
              v-model="selectAll"
              @change="toggleSelectAll"
              :indeterminate="selectedPolls.length > 0 && selectedPolls.length < activePolls.length"
              label="Select all polls"
              hide-details
              dense
            ></v-checkbox>
          </div>

          <v-row>
            <v-col v-for="(poll, i) in activePolls" :key="poll.id" cols="12" md="6">
              <v-card 
                class="poll-card" 
                elevation="2"
                :class="{ 'selected-card': selectedPolls.includes(poll.id) }"
              >
                <div class="d-flex align-start">
                  <div class="pa-2">
                    <v-checkbox
                      :value="poll.id"
                      v-model="selectedPolls"
                      hide-details
                      dense
                    ></v-checkbox>
                  </div>
                  <div class="flex-grow-1">
                    <v-card-title class="text-h6 d-flex align-center pt-3">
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
                  </div>
                </div>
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
                  <p class="mt-2 text-body-2"><strong>Published to:</strong> 
                    <v-chip small :color="poll.visibility === 'All Participants' ? 'grey' : 'green'" text-color="white" class="ml-1">
                      {{ poll.visibility || 'All Participants' }}
                    </v-chip>
                  </p>
                  <v-chip small color="grey" text-color="white">Closed</v-chip>
                </v-card-text>
                <v-card-actions>
                  <v-btn small outlined color="success" @click="viewResults(poll)">
                    <v-icon small left>mdi-chart-bar</v-icon>
                    View Results
                  </v-btn>
                  <v-btn small outlined color="primary" @click="reactivatePoll(poll.id, i)">
                    <v-icon small left>mdi-restore</v-icon>
                    Reactivate
                  </v-btn>
                </v-card-actions>
              </v-card>
            </v-col>
          </v-row>
          <div v-if="archivedPolls.length === 0" class="text-center text-body-1 grey--text">
            No archived polls or quizzes.
          </div>
        </v-sheet>

        <!-- Floating Refresh Button -->
        <v-fab
          location="bottom end"
          size="large"
          color="info"
          icon="mdi-refresh"
          @click="refreshData"
          :loading="refreshing"
          app
          style="z-index: 9999;"
        />

        <PollResultsView
          v-model="showResultsDialog"
          :poll="selectedPoll"
          @error="showError"
          @success="showSuccess"
        />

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
                        item-title="title"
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
                        placeholder="e.g., fun-play-12"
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
                          item-title="text"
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
                    <div class="d-flex align-center justify-space-between mb-3">
                      <h4>{{ currentPoll.type === 'quiz' ? 'Quiz' : 'Poll' }} Questions ({{ currentPoll.questions.length }})</h4>
                    </div>
                    
                    <div ref="questionsContainer">
                      <v-card
                        v-for="(q, i) in currentPoll.questions"
                        :key="`question-${i}`"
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
                                    item-title="text"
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
                                    v-model="q.correctAnswer"
                                    :items="trueFalseOptions"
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
                              @click="saveEditedQuestion(i)"
                              color="success"
                              title="Save Question"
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
                  </div>
                </v-col>
              </v-row>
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

      <!-- Quick Actions Floating Button -->
      <v-speed-dial
        v-model="speedDial"
        fixed
        bottom
        right
        direction="up"
        transition="slide-y-reverse-transition"
      >
        <template v-slot:activator>
          <v-btn
            v-model="speedDial"
            color="primary"
            dark
            large
            fab
          >
            <v-icon v-if="speedDial">mdi-close</v-icon>
            <v-icon v-else>mdi-plus</v-icon>
          </v-btn>
        </template>

        <v-btn
          fab
          dark
          small
          color="success"
          @click="quickCreatePoll"
        >
          <v-icon>mdi-poll</v-icon>
        </v-btn>

        <v-btn
          fab
          dark
          small
          color="orange"
          @click="quickCreateQuiz"
        >
          <v-icon>mdi-help-circle</v-icon>
        </v-btn>

        <v-btn
          fab
          dark
          small
          color="blue"
          @click="openAIDialog"
        >
          <v-icon>mdi-robot</v-icon>
        </v-btn>

        <v-btn
          fab
          dark
          small
          color="purple"
          @click="navigateTo('class-management')"
        >
          <v-icon>mdi-account-group</v-icon>
        </v-btn>
      </v-speed-dial>
    </v-main>
  </v-app>
</template>

<script setup>

import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { exportResultsToCSV, exportResultsToPDF } from  '../components/Export'
import pollService from '../services/PollServices'
import classService from '../services/ClassServices'
import PollResultsView from '../components/PollResultsView.vue'

// Router setup
const router = useRouter()
const drawer = ref(false)
const speedDial = ref(false)

function navigateTo(view) {
  drawer.value = false
  
  if (view === 'class-management') {
    router.push({ name: 'classManagement' })
  }
  
}

// Poll-related reactive variables
const polls = ref([])
const dialog = ref(false)
const editIndex = ref(-1)
const loading = ref(false)
const saving = ref(false)
const refreshing = ref(false)
const errorSnackbar = ref(false)
const successSnackbar = ref(false)
const errorMessage = ref('')
const successMessage = ref('')
const editingQuestion = ref(-1)
const showResultsDialog = ref(false)
const selectedPoll = ref(null)

// Search and Filter variables
const searchQuery = ref('')
const filterType = ref('All')
const sortBy = ref('Newest')

// Bulk Actions variables
const selectedPolls = ref([])
const selectAll = ref(false)
const bulkAction = ref(null)

// Questions container reference
const questionsContainer = ref(null)

// Confirmation Dialog variables
const confirmDialog = ref({
  show: false,
  title: '',
  message: '',
  confirmText: 'OK',
  confirmColor: 'primary',
  action: null
})

// AI-related reactive variables
const creationOptionsDialog = ref(false)
const aiDialog = ref(false)
const aiInput = ref('')
const aiLoading = ref(false)
const generatedPoll = ref(null)
const aiType = ref('poll') 
const classes = ref([])
const currentPoll = ref({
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

const newQuestion = ref({ 
  text: '', 
  type: '', 
  options: [],
  correctAnswerIndex: null, 
  correctAnswer: null 
})
const newOption = ref('')

const typeOptions = [
  { title: "Poll (Opinion/Preference)", value: "poll" },
  { title: "Quiz (Knowledge Test)", value: "quiz" }
]

const questionTypes = ['Multiple Choice', 'True/False']
const trueFalseOptions = ['True', 'False']

// Filter and Sort Options
const filterOptions = [
  { text: 'All', value: 'All' },
  { text: 'Polls Only', value: 'poll' },
  { text: 'Quizzes Only', value: 'quiz' }
]

const sortOptions = [
  { text: 'Newest First', value: 'Newest' },
  { text: 'Oldest First', value: 'Oldest' },
  { text: 'Title A-Z', value: 'TitleAsc' },
  { text: 'Title Z-A', value: 'TitleDesc' }
]

// Computed properties
const classNames = computed(() => classes.value.map(cls => cls.name))
const visibilityOptions = computed(() => ['All Participants', ...classNames.value])

const activePolls = computed(() => {
  let filteredPolls = polls.value.filter(p => p.status !== 'Closed')
  
  // Apply search filter
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase()
    filteredPolls = filteredPolls.filter(poll => 
      poll.title.toLowerCase().includes(query) ||
      (poll.description && poll.description.toLowerCase().includes(query))
    )
  }
  
  // Apply type filter
  if (filterType.value !== 'All') {
    filteredPolls = filteredPolls.filter(poll => poll.type === filterType.value)
  }
  
  // Apply sorting
  filteredPolls.sort((a, b) => {
    switch (sortBy.value) {
      case 'Oldest':
        return new Date(a.createdAt || a.startDateTime) - new Date(b.createdAt || b.startDateTime)
      case 'TitleAsc':
        return a.title.localeCompare(b.title)
      case 'TitleDesc':
        return b.title.localeCompare(a.title)
      case 'Newest':
      default:
        return new Date(b.createdAt || b.startDateTime) - new Date(a.createdAt || a.startDateTime)
    }
  })
  
  return filteredPolls
})

const archivedPolls = computed(() => polls.value.filter(p => p.status === 'Closed'))

function getCorrectAnswerOptions(options) {
  if (!options || !Array.isArray(options)) return []
  
  return options.map((opt, idx) => {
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

function isCorrectOption(question, optionIndex, optionText) {
  if (question.type === 'Multiple Choice') {
    return question.correctAnswerIndex === optionIndex
  }
  if (question.type === 'True/False') {
    return question.correctAnswer === optionText
  }
  return false
}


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
    if (currentPoll.value.type === 'quiz' && newQuestion.value.correctAnswerIndex === null) return false
  }
  
  if (newQuestion.value.type === 'True/False') {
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

// Quick Actions Functions
function quickCreatePoll() {
  speedDial.value = false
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

function quickCreateQuiz() {
  speedDial.value = false
  editIndex.value = -1
  Object.assign(currentPoll.value, {
    title: '',
    description: '',
    type: 'quiz',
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

// Bulk Actions Functions
function toggleSelectAll() {
  if (selectAll.value) {
    selectedPolls.value = activePolls.value.map(poll => poll.id)
  } else {
    selectedPolls.value = []
  }
}

function clearSelection() {
  selectedPolls.value = []
  selectAll.value = false
}

async function bulkDeletePolls() {
  if (selectedPolls.value.length === 0) return
  
  showConfirmDialog(
    'Bulk Delete',
    `Are you sure you want to delete ${selectedPolls.value.length} selected item(s)? This action cannot be undone.`,
    async () => {
      try {
        loading.value = true
        for (const pollId of selectedPolls.value) {
          await pollService.deletePoll(pollId)
        }
        showSuccess(`${selectedPolls.value.length} item(s) deleted successfully`)
        await loadPolls()
        clearSelection()
      } catch (error) {
        showError('Failed to delete some items')
      } finally {
        loading.value = false
      }
    },
    'Delete All',
    'error'
  )
}

async function bulkArchivePolls() {
  if (selectedPolls.value.length === 0) return
  
  showConfirmDialog(
    'Bulk Archive',
    `Are you sure you want to archive ${selectedPolls.value.length} selected item(s)? They will be moved to the archived section.`,
    async () => {
      try {
        loading.value = true
        for (const pollId of selectedPolls.value) {
          await pollService.archivePoll(pollId)
        }
        showSuccess(`${selectedPolls.value.length} item(s) archived successfully`)
        await loadPolls()
        clearSelection()
      } catch (error) {
        showError('Failed to archive some items')
      } finally {
        loading.value = false
      }
    },
    'Archive All',
    'orange'
  )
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
    type: generatedPoll.value.type, 
    visibility: 'All Participants',
    password: '',
    startDateTime: '',
    timePerQuestion: 30,
    anonymous: false,
    questions: generatedPoll.value.questions.map(q => ({
      text: q.text,
      type: q.type,
      options: [...(q.options || [])],
      correctAnswerIndex: q.correctAnswerIndex, 
      correctAnswer: q.correctAnswer 
    }))
  }

  closeAIDialog()
  editIndex.value = -1
  dialog.value = true

  showSuccess(`AI-generated ${generatedPoll.value.type} loaded! You can now review and modify before saving.`)
}

async function loadPolls() {
  loading.value = true
  try {
    const user = JSON.parse(localStorage.getItem('user'))
    const res = await pollService.getPollsByUser(user.email)
    polls.value = res.map(poll => ({
      ...poll,
      type: poll.type || 'poll' 
    }))
  } catch (err) {
    showError('Failed to load polls')
  } finally {
    loading.value = false
  }
}

async function loadClassNames() {
  try {
    const classData = await classService.getClasses()
    classes.value = classData
  } catch (err) {
    console.error('Failed to load class names:', err)
  }
}


function normalizeQuestions(poll) {
  if (!poll.questions || !Array.isArray(poll.questions)) {
    return []
  }

  return poll.questions.map(q => {
    let options = []
    if (Array.isArray(q.options)) {
      options = q.options.map(opt => {
        if (typeof opt === 'string') {
          return opt
        } else if (typeof opt === 'object' && opt !== null) {
          return opt.text || opt.option || opt.answer || opt.optionText || String(opt)
        }
        return String(opt)
      })
    }
    if (q.type === 'True/False' && options.length === 0) {
      options = ['True', 'False']
    }

    let correctAnswerIndex = null
    let correctAnswer = null

    if (poll.type === 'quiz') {
      if (q.type === 'Multiple Choice') {
        if (typeof q.correctAnswerIndex === 'number' && q.correctAnswerIndex >= 0) {
          correctAnswerIndex = q.correctAnswerIndex
        } else if (typeof q.correct_answer_index === 'number' && q.correct_answer_index >= 0) {
          correctAnswerIndex = q.correct_answer_index
        } else if (typeof q.correctAnswer === 'string' && options.includes(q.correctAnswer)) {
          correctAnswerIndex = options.indexOf(q.correctAnswer)
        } else if (typeof q.correct_answer === 'string' && options.includes(q.correct_answer)) {
          correctAnswerIndex = options.indexOf(q.correct_answer)
        }
        else if (typeof q.correctAnswer === 'object' && q.correctAnswer !== null) {
          if (typeof q.correctAnswer.value === 'number') {
            correctAnswerIndex = q.correctAnswer.value
          } else if (typeof q.correctAnswer.text === 'string') {
            correctAnswerIndex = options.indexOf(q.correctAnswer.text)
          }
        }

        if (correctAnswerIndex !== null && correctAnswerIndex >= 0 && correctAnswerIndex < options.length) {
          correctAnswer = options[correctAnswerIndex]
        }
      } else if (q.type === 'True/False') {
        if (q.correctAnswer === 'True' || q.correctAnswer === 'False') {
          correctAnswer = q.correctAnswer
        } else if (q.correct_answer === 'True' || q.correct_answer === 'False') {
          correctAnswer = q.correct_answer
        } else if (typeof q.correctAnswer === 'boolean') {
          correctAnswer = q.correctAnswer ? 'True' : 'False'
        } else if (typeof q.correct_answer === 'boolean') {
          correctAnswer = q.correct_answer ? 'True' : 'False'
        }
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
    const pollData = {
      ...currentPoll.value,
      questions: currentPoll.value.questions.map(q => {
        const questionData = {
          text: q.text,
          type: q.type,
          options: [...(q.options || [])]
        }

        if (currentPoll.value.type === 'quiz') {
          if (q.type === 'Multiple Choice' && typeof q.correctAnswerIndex === 'number') {
            questionData.correctAnswerIndex = q.correctAnswerIndex
            questionData.correct_answer_index = q.correctAnswerIndex 
            questionData.correctAnswer = q.options[q.correctAnswerIndex]
            questionData.correct_answer = q.options[q.correctAnswerIndex]
          } else if (q.type === 'True/False' && q.correctAnswer) {
            questionData.correctAnswer = q.correctAnswer
            questionData.correct_answer = q.correctAnswer 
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


async function deletePoll(id) {
  const poll = polls.value.find(p => p.id === id)
  const type = poll?.type === 'quiz' ? 'quiz' : 'poll'
  
  showConfirmDialog(
    `Delete ${type === 'quiz' ? 'Quiz' : 'Poll'}`,
    `Are you sure you want to delete this ${type}? This action cannot be undone.`,
    async () => {
      try {
        await pollService.deletePoll(id)
        showSuccess(`${type === 'quiz' ? 'Quiz' : 'Poll'} deleted successfully`)
        await loadPolls()
      } catch {
        showError('Delete failed')
      }
    },
    'Delete',
    'error'
  )
}

async function archivePoll(id) {
  const poll = polls.value.find(p => p.id === id)
  const type = poll?.type === 'quiz' ? 'quiz' : 'poll'
  
  showConfirmDialog(
    `Archive ${type === 'quiz' ? 'Quiz' : 'Poll'}`,
    `Are you sure you want to archive this ${type}? It will be moved to the archived section.`,
    async () => {
      try {
        await pollService.archivePoll(id)
        showSuccess(`${type === 'quiz' ? 'Quiz' : 'Poll'} archived successfully`)
        await loadPolls()
      } catch {
        showError('Archive failed')
      }
    },
    'Archive',
    'orange'
  )
}

async function reactivatePoll(id) {
  const poll = polls.value.find(p => p.id === id)
  const type = poll?.type === 'quiz' ? 'quiz' : 'poll'
  
  showConfirmDialog(
    `Reactivate ${type === 'quiz' ? 'Quiz' : 'Poll'}`,
    `Are you sure you want to reactivate this ${type}? It will be moved back to the active section.`,
    async () => {
      try {
        await pollService.reactivatePoll(id)
        showSuccess(`${type === 'quiz' ? 'Quiz' : 'Poll'} reactivated successfully`)
        await loadPolls()
      } catch {
        showError('Reactivation failed')
      }
    },
    'Reactivate',
    'success'
  )
}

// Confirmation Dialog Functions
function showConfirmDialog(title, message, action, confirmText = 'OK', confirmColor = 'primary') {
  confirmDialog.value = {
    show: true,
    title,
    message,
    confirmText,
    confirmColor,
    action
  }
}

function confirmAction() {
  if (confirmDialog.value.action) {
    confirmDialog.value.action()
  }
  confirmDialog.value.show = false
}

function editPoll(poll, idx) {
  if (!poll) return
  editIndex.value = idx
  editingQuestion.value = -1
  const clonedPoll = JSON.parse(JSON.stringify(poll))
  let startDate = ''
  let startTime = ''
  
  if (clonedPoll.startDateTime) {
    const dateTime = new Date(clonedPoll.startDateTime)
    if (!isNaN(dateTime.getTime())) {
      startDate = dateTime.toISOString().split('T')[0]
      startTime = dateTime.toTimeString().split(' ')[0].substring(0, 5)
    }
  }

  const normalizedQuestions = normalizeQuestions(clonedPoll)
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
    type: 'poll', 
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
  
  // Ensure reactivity by triggering a refresh
  currentPoll.value.questions = [...currentPoll.value.questions]
}

function removeQuestionOption(questionIndex, optionIndex) {
  const question = currentPoll.value.questions[questionIndex]
  question.options.splice(optionIndex, 1)
  
  if (question.correctAnswerIndex === optionIndex) {
    question.correctAnswerIndex = null
  } else if (question.correctAnswerIndex > optionIndex) {
    question.correctAnswerIndex--
  }
  
  // Ensure reactivity by triggering a refresh
  currentPoll.value.questions = [...currentPoll.value.questions]
}

// Function to save edited question
function saveEditedQuestion(questionIndex) {
  editingQuestion.value = -1
  
  // Ensure reactivity and log the current state
  console.log(`Saved question ${questionIndex}:`, {
    text: currentPoll.value.questions[questionIndex].text,
    type: currentPoll.value.questions[questionIndex].type,
    correctAnswerIndex: currentPoll.value.questions[questionIndex].correctAnswerIndex,
    correctAnswer: currentPoll.value.questions[questionIndex].correctAnswer,
    options: currentPoll.value.questions[questionIndex].options
  })
  
  currentPoll.value.questions = [...currentPoll.value.questions]
}

function viewResults(poll) {
    selectedPoll.value = poll
    showResultsDialog.value = true
}


function formatDateTime(dateTime) {
  if (!dateTime) return "Not scheduled"
  return new Date(dateTime).toLocaleString()
}

async function refreshData() {
  refreshing.value = true
  try {
    await Promise.all([
      loadPolls(),
      loadClassNames()
    ])
    showSuccess('Data refreshed successfully')
  } catch (error) {
    showError('Failed to refresh data')
  } finally {
    refreshing.value = false
  }
}

const components = {
  PollResultsView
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
  transition: all 0.3s ease;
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

/* Selected card styling */
.selected-card {
  border: 2px solid #1976d2 !important;
  box-shadow: 0 4px 12px rgba(25, 118, 210, 0.3) !important;
  background-color: rgba(25, 118, 210, 0.05);
}

/* Hover effect for poll cards */
.poll-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 25px rgba(0, 0, 0, 0.15);
}

/* Speed dial positioning */
.v-speed-dial {
  z-index: 1000;
}

/* Bulk actions styling */
.v-alert.dense {
  border-radius: 8px;
}

/* Drag and Drop styling */
.draggable-question {
  cursor: grab;
  transition: all 0.3s ease;
  position: relative;
}


</style>
