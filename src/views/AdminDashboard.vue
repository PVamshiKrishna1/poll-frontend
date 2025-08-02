<template>
  <v-container>
    <h1>Admin Dashboard</h1>
    <Snackbar ref="snackbar" />

    <v-row class="mb-4">
      <v-col cols="6" md="3">
        <v-card class="stats-card clickable" @click="showUsers('Student')">
          <v-card-text class="text-center">
            <div class="stats-number">{{ studentCount }}</div>
            <div class="stats-label">Students</div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="6" md="3">
        <v-card class="stats-card clickable" @click="showUsers('Instructor')">
          <v-card-text class="text-center">
            <div class="stats-number">{{ instructorCount }}</div>
            <div class="stats-label">Instructors</div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="6" md="3">
        <v-card class="stats-card clickable" @click="showAllPolls">
          <v-card-text class="text-center">
            <div class="stats-number">{{ totalPolls }}</div>
            <div class="stats-label">Total Polls</div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="6" md="3">
        <v-card class="stats-card clickable" @click="showAllClasses">
          <v-card-text class="text-center">
            <div class="stats-number">{{ totalClasses }}</div>
            <div class="stats-label">Total Classes</div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <v-row class="mb-4">
      <v-col cols="12" md="6">
        <v-btn color="success" block @click="showCreatePollDialog = true">
          <v-icon left>mdi-poll</v-icon> Create New Poll
        </v-btn>
      </v-col>
      <v-col cols="12" md="6">
        <v-btn color="info" block @click="showCreateClassDialog = true">
          <v-icon left>mdi-plus-box</v-icon> Create New Class
        </v-btn>
      </v-col>
    </v-row>

    <v-dialog v-model="showDialog" fullscreen persistent>
      <v-card class="modal-card">
        <v-card-title class="modal-header">
          <div class="header-content">
            <v-icon class="mr-2" color="white">{{ getDialogIcon() }}</v-icon>
            <span class="modal-title">{{ dialogTitle }}</span>
          </div>
          <v-btn icon variant="text" @click="closeDialog">
            <v-icon color="white">mdi-close</v-icon>
          </v-btn>
        </v-card-title>

        <v-divider></v-divider>

        <v-card-text class="modal-content">
          <v-data-table
            v-if="dialogType === 'users'"
            :headers="userHeaders"
            :items="userList"
            :loading="loading"
            class="elevation-1"
            :items-per-page="10"
          >
            <template v-slot:item.createdAt="{ item }">
              <v-chip size="small" color="grey" variant="outlined">
                {{ formatDate(item.createdAt) }}
              </v-chip>
            </template>

            <template v-slot:item.subRole="{ item }">
              <v-chip
                size="small"
                :color="getSubRoleColor(item.subRole)"
                variant="tonal"
              >
                {{ item.subRole || 'N/A' }}
              </v-chip>
            </template>

            <template v-slot:item.email="{ item }">
              <span class="text-primary">{{ item.email }}</span>
            </template>

            <template v-slot:item.enrolledClassesCount="{ item }">
              <div v-if="item.enrolledClasses && item.enrolledClasses.length > 0">
                <v-chip
                  v-for="(classItem, index) in item.enrolledClasses"
                  :key="index"
                  size="x-small"
                  color="primary"
                  variant="outlined"
                  class="ma-1"
                >
                  {{ classItem.name }}
                </v-chip>
                <div class="text-caption grey--text">
                  ({{ item.enrolledClasses.length }} total)
                </div>
              </div>
              <div v-else class="text-caption grey--text">
                No classes
              </div>
            </template>

            <template v-slot:item.actions="{ item }">
              <v-btn icon size="small" @click="editUser(item)">
                <v-icon>mdi-pencil</v-icon>
              </v-btn>
              <v-btn icon size="small" color="primary" @click="showUserClasses(item)" v-if="item.role === 'Student'">
                <v-icon>mdi-account-group</v-icon>
              </v-btn>
              <v-btn icon size="small" color="error" @click="deleteUser(item.id)">
                <v-icon>mdi-delete</v-icon>
              </v-btn>
            </template>
          </v-data-table>

          <v-data-table
            v-if="dialogType === 'polls'"
            :headers="pollHeaders"
            :items="pollList"
            :loading="loading"
            class="elevation-1"
            :items-per-page="10"
          >
            <template v-slot:item.startDateTime="{ item }">
              {{ formatDateTime(item.startDateTime) }}
            </template>

            <template v-slot:item.visibility="{ item }">
              <v-chip size="small" color="info" variant="outlined">
                {{ item.visibility }}
              </v-chip>
            </template>

            <template v-slot:item.actions="{ item }">
              <v-btn icon size="small" @click="editPoll(item)">
                <v-icon>mdi-pencil</v-icon>
              </v-btn>
              <v-btn icon size="small" @click="viewResults(item)">
                <v-icon>mdi-chart-bar</v-icon>
              </v-btn>
              <v-btn icon size="small" color="error" @click="deletePoll(item.id)">
                <v-icon>mdi-delete</v-icon>
              </v-btn>
            </template>
          </v-data-table>
          <v-data-table
            v-if="dialogType === 'classes'"
            :headers="classHeaders"
            :items="classList"
            :loading="loading"
            class="elevation-1"
            :items-per-page="10"
          >
            <template v-slot:item.studentCount="{ item }">
              {{ item.students?.length || 0 }}
            </template>

            <template v-slot:item.createdAt="{ item }">
              {{ formatDate(item.createdAt) }}
            </template>

            <template v-slot:item.actions="{ item }">
              <v-btn icon size="small" @click="editClass(item)">
                <v-icon>mdi-pencil</v-icon>
              </v-btn>
              <v-btn icon size="small" color="error" @click="deleteClass(item.id)">
                <v-icon>mdi-delete</v-icon>
              </v-btn>
            </template>
          </v-data-table>
        </v-card-text>
      </v-card>
    </v-dialog>

    <v-dialog v-model="showEditUserDialog" max-width="500px">
      <v-card>
        <v-card-title>Edit User</v-card-title>
        <v-card-text>
          <v-text-field v-model="editingUser.firstName" label="First Name" outlined></v-text-field>
          <v-text-field v-model="editingUser.lastName" label="Last Name" outlined></v-text-field>
          <v-text-field v-model="editingUser.subRole" label="Student Type (e.g., Freshman, Graduate)" outlined></v-text-field>
        </v-card-text>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn @click="showEditUserDialog = false">Cancel</v-btn>
          <v-btn color="primary" @click="saveUserEdit">Save</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="showCreatePollDialog" max-width="600px">
      <v-card>
        <v-card-title>Create New Poll</v-card-title>
        <v-card-text>
          <v-text-field v-model="newPoll.title" label="Poll Title" outlined required></v-text-field>
          <v-textarea v-model="newPoll.description" label="Description" outlined></v-textarea>
          <v-select
              v-model="newPoll.classId"
              :items="[{id: null, name: 'All Participants'}, ...allClasses]"
              item-title="name"
              item-value="id"
              label="Visibility"
              outlined
            ></v-select>
          <v-select
            v-if="newPoll.visibility === 'Specific Classes'"
            v-model="newPoll.classId"
            :items="classListForPolls"
            item-title="name"
            item-value="id"
            label="Select Class"
            outlined
          ></v-select>
          <v-checkbox v-model="newPoll.anonymous" label="Anonymous Poll"></v-checkbox>
          <v-text-field v-model="newPoll.startDate" label="Start Date" type="date" outlined required></v-text-field>
          <v-text-field v-model="newPoll.startTime" label="Start Time" type="time" outlined required></v-text-field>

          <h4 class="mt-4">Questions</h4>
          <div v-for="(question, qIndex) in newPoll.questions" :key="qIndex" class="mb-4 pa-3 border rounded">
            <v-text-field v-model="question.text" :label="`Question ${qIndex + 1}`" outlined dense required></v-text-field>
            <v-select
              v-model="question.type"
              :items="['Multiple Choice', 'True/False', 'Short Answer']"
              label="Question Type"
              outlined dense
            ></v-select>
            <div v-if="question.type === 'Multiple Choice'">
              <v-text-field
                v-for="(option, oIndex) in question.options"
                :key="oIndex"
                v-model="option.text"
                :label="`Option ${oIndex + 1}`"
                outlined dense
                class="mb-1"
              >
                <template v-slot:append-inner>
                  <v-btn icon size="small" @click="removeOption(qIndex, oIndex)" :disabled="question.options.length <= 2">
                    <v-icon>mdi-minus-circle</v-icon>
                  </v-btn>
                </template>
              </v-text-field>
              <v-btn small color="secondary" @click="addOption(qIndex)">Add Option</v-btn>
            </div>
            <v-btn small color="error" class="mt-2" @click="removeQuestion(qIndex)" :disabled="newPoll.questions.length <= 1">Remove Question</v-btn>
          </div>
          <v-btn color="primary" @click="addQuestion">Add Question</v-btn>
        </v-card-text>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn @click="showCreatePollDialog = false">Cancel</v-btn>
          <v-btn color="success" @click="createPoll" :disabled="!canCreatePoll">Create</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="showEditPollDialog" max-width="600px">
      <v-card>
        <v-card-title>Edit Poll</v-card-title>
        <v-card-text>
          <v-text-field v-model="editingPoll.title" label="Poll Title" outlined></v-text-field>
          <v-textarea v-model="editingPoll.description" label="Description" outlined></v-textarea>
          <v-select
              v-model="editingPoll.classId"
              :items="[{id: null, name: 'All Participants'}, ...allClasses]"
              item-title="name"
              item-value="id"
              label="Visibility"
              outlined
            ></v-select>
          <v-select
            v-if="editingPoll.visibility === 'Specific Classes'"
            v-model="editingPoll.classId"
            :items="classListForPolls"
            item-title="name"
            item-value="id"
            label="Select Class"
            outlined
          ></v-select>
          <v-checkbox v-model="editingPoll.anonymous" label="Anonymous Poll"></v-checkbox>
          <v-text-field v-model="editingPoll.startDate" label="Start Date" type="date" outlined></v-text-field>
          <v-text-field v-model="editingPoll.startTime" label="Start Time" type="time" outlined></v-text-field>

          <h4 class="mt-4">Questions</h4>
          <div v-for="(question, qIndex) in editingPoll.questions" :key="qIndex" class="mb-4 pa-3 border rounded">
            <v-text-field v-model="question.text" :label="`Question ${qIndex + 1}`" outlined dense></v-text-field>
            <v-select
              v-model="question.type"
              :items="['Multiple Choice', 'True/False', 'Short Answer']"
              label="Question Type"
              outlined dense
            ></v-select>
            <div v-if="question.type === 'Multiple Choice'">
              <v-text-field
                v-for="(option, oIndex) in question.options"
                :key="oIndex"
                v-model="option.text"
                :label="`Option ${oIndex + 1}`"
                outlined dense
                class="mb-1"
              >
                <template v-slot:append-inner>
                  <v-btn icon size="small" @click="removeOptionEdit(qIndex, oIndex)">
                    <v-icon>mdi-minus-circle</v-icon>
                  </v-btn>
                </template>
              </v-text-field>
              <v-btn small color="secondary" @click="addOptionEdit(qIndex)">Add Option</v-btn>
            </div>
            <v-btn small color="error" class="mt-2" @click="removeQuestionEdit(qIndex)">Remove Question</v-btn>
          </div>
          <v-btn color="primary" @click="addQuestionEdit">Add Question</v-btn>
        </v-card-text>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn @click="showEditPollDialog = false">Cancel</v-btn>
          <v-btn color="primary" @click="savePollEdit">Save</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="showPollResultsDialog" max-width="700px">
      <v-card>
        <v-card-title>{{ selectedPoll?.title }} - Results</v-card-title>
        <v-card-text v-if="!loadingResults">
          <div v-if="pollResults && pollResults.questions?.length">
            <p>Total Responses: {{ pollResults.totalResponses }}</p>
            <div v-for="(question, i) in pollResults.questions" :key="i">
              <h4>{{ question.text }}</h4>
              <v-progress-linear
                v-for="(option, idx) in question.options"
                :key="idx"
                :value="(option.count / (question.totalResponses || 1)) * 100"
                :color="getBarColor(idx)"
                height="20"
                class="mb-2"
              >
                <template #default>
                  <strong>{{ option.text }}:</strong> {{ option.count }}
                </template>
              </v-progress-linear>
            </div>
          </div>
          <div v-else>No responses yet.</div>
        </v-card-text>
        <v-card-text v-else>
          <v-progress-circular indeterminate />
          Loading results...
        </v-card-text>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn @click="showPollResultsDialog = false">Close</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="showCreateClassDialog" max-width="500px">
      <v-card>
        <v-card-title>Create New Class</v-card-title>
        <v-card-text>
          <v-text-field v-model="newClass.name" label="Class Name" outlined required></v-text-field>
        </v-card-text>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn @click="showCreateClassDialog = false">Cancel</v-btn>
          <v-btn color="info" @click="createClass" :disabled="!newClass.name.trim()">Create</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="showEditClassDialog" max-width="500px">
      <v-card>
        <v-card-title>Edit Class</v-card-title>
        <v-card-text>
          <v-text-field v-model="editingClass.name" label="Class Name" outlined></v-text-field>
        </v-card-text>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn @click="showEditClassDialog = false">Cancel</v-btn>
          <v-btn color="primary" @click="saveClassEdit">Save</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="showViewClassStudentsDialog" max-width="700px">
      <v-card>
        <v-card-title>{{ selectedClass?.name }} - Students</v-card-title>
        <v-card-text>
          <v-list dense>
            <v-list-item v-for="student in selectedClassStudents" :key="student.id">
              <v-list-item-content>
                <v-list-item-title>{{ student.firstName }} {{ student.lastName }} ({{ student.email }})</v-list-item-title>
              </v-list-item-content>
              <v-list-item-action>
                <v-btn small color="error" @click="removeStudentFromClass(selectedClass.id, student.id)">Remove</v-btn>
              </v-list-item-action>
            </v-list-item>
          </v-list>
          <div v-if="selectedClassStudents.length === 0" class="text-center grey--text">
            No students in this class.
          </div>

          <v-divider class="my-4"></v-divider>

          <h4 class="mb-2">Add Students to Class</h4>
          <v-select
            v-model="selectedStudentsToAdd"
            :items="availableStudents"
            item-title="email"
            item-value="id"
            label="Select Students to Add"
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
          <v-btn color="primary" @click="addSelectedStudentsToClass" :disabled="selectedStudentsToAdd.length === 0">
            Add Selected
          </v-btn>
        </v-card-text>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn @click="showViewClassStudentsDialog = false">Close</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="showUserClassesDialog" max-width="600px">
      <v-card>
        <v-card-title>{{ selectedUser?.firstName }} {{ selectedUser?.lastName }}'s Classes</v-card-title>
        <v-card-text>
          <v-list>
            <v-list-item v-for="cls in userClasses" :key="cls.id">
              <v-list-item-content>
                <v-list-item-title>{{ cls.name }}</v-list-item-title>
              </v-list-item-content>
              <v-list-item-action>
                <v-btn small color="error" @click="removeStudentFromClass(cls.id, selectedUser.id)">Remove</v-btn>
              </v-list-item-action>
            </v-list-item>
          </v-list>
          <div v-if="userClasses.length === 0" class="text-center grey--text">
            Not enrolled in any classes
          </div>

          <v-divider class="my-4"></v-divider>

          <h4 class="mb-2">Add to Class</h4>
          <v-select
            v-model="selectedClassesForUser"
            :items="allClasses"
            item-title="name"
            item-value="id"
            label="Select Classes to Add"
            multiple
            chips
            small-chips
            outlined
            clearable
          >
            <template v-slot:item="{ props, item }">
              <v-list-item
                v-bind="props"
                :title="item.raw.name"
              ></v-list-item>
            </template>
          </v-select>
          <v-btn color="primary" @click="addSelectedClassesToUser" :disabled="selectedClassesForUser.length === 0">
            Add Selected
          </v-btn>
        </v-card-text>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn @click="showUserClassesDialog = false">Close</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-overlay :value="loading">
      <v-progress-circular indeterminate size="64"></v-progress-circular>
    </v-overlay>
  </v-container>
</template>

<script setup>
import { ref, onMounted, computed, watch } from "vue";
import Snackbar from "../components/Snackbar.vue";
import adminService from "../services/AdminServices";
import pollService from "../services/PollServices";
import classService from "../services/ClassServices";

const snackbar = ref(null);
const studentCount = ref(0);
const instructorCount = ref(0);
const totalPolls = ref(0);
const totalClasses = ref(0);

const selectedUser = ref(null);
const showUserClassesDialog = ref(false);
const userClasses = ref([]);
const selectedClassesForUser = ref([]);
const allClasses = ref([]);

const showDialog = ref(false);
const dialogType = ref('');
const selectedRole = ref('');
const userList = ref([]);
const pollList = ref([]);
const classList = ref([]);
const loading = ref(false);

const showEditUserDialog = ref(false);
const editingUser = ref({});

const showCreatePollDialog = ref(false);

const newPoll = ref({
  title: '',
  description: '',
  classId: null, 
  anonymous: false,
  startDate: '',
  startTime: '',
  questions: [{ text: '', type: 'Multiple Choice', options: [{ text: '' }, { text: '' }] }]
});

const showEditPollDialog = ref(false);
const editingPoll = ref({});
const selectedPoll = ref(null);
const showPollResultsDialog = ref(false);
const pollResults = ref(null);
const loadingResults = ref(false);
let refreshInterval = null;

const showCreateClassDialog = ref(false);
const newClass = ref({ name: '' });

const showEditClassDialog = ref(false);
const editingClass = ref({});



const userHeaders = computed(() => {
  const baseHeaders = [
    { title: 'ID', key: 'id' },
    { title: 'First Name', key: 'firstName' },
    { title: 'Last Name', key: 'lastName' },
    { title: 'Email', key: 'email' }
  ];

  if (selectedRole.value === 'Student') {
    return [
      ...baseHeaders,
      { title: 'Enrolled Classes', key: 'enrolledClassesCount' },
      { title: 'Student Type', key: 'subRole' },
      { title: 'Created Date', key: 'createdAt' },
      { title: 'Actions', key: 'actions', sortable: false }
    ];
  } else {
    // For Instructors
    return [
      ...baseHeaders,
      { title: 'Created Date', key: 'createdAt' },
      { title: 'Actions', key: 'actions', sortable: false }
    ];
  }
});
const pollHeaders = ref([
  { title: 'Title', key: 'title' },
  { title: 'Created By', key: 'createdBy' },
  { title: 'Start Date', key: 'startDateTime' },
  { title: 'Visibility', key: 'visibility' },
  { title: 'Actions', key: 'actions', sortable: false }
]);

const classHeaders = ref([
  { title: 'Class Name', key: 'name' },
  { title: 'Total Students', key: 'studentCount' },
  { title: 'Created', key: 'createdAt' },
  { title: 'Actions', key: 'actions', sortable: false }
]);

const dialogTitle = computed(() => {
  if (dialogType.value === 'users') return `${selectedRole.value}s (${userList.value.length})`;
  if (dialogType.value === 'polls') return `All Polls (${pollList.value.length})`;
  if (dialogType.value === 'classes') return `All Classes (${classList.value.length})`;
  return '';
});

const classListForPolls = computed(() => {
  return allClasses.value.map(cls => ({ id: cls.id, name: cls.name }));
});

onMounted(() => {
  loadDashboardStats();
  loadAllPolls();
  loadAllClasses();
});

async function loadDashboardStats() {
  try {
    const stats = await adminService.fetchDashboardStats();
    studentCount.value = stats.studentCount;
    instructorCount.value = stats.instructorCount;
  } catch (error) {
    snackbar.value?.showMessage("Could not load dashboard statistics", "error");
  }
}

async function loadAllPolls() {
  try {
    const polls = await adminService.getAllPolls();
    totalPolls.value = polls.length;
    pollList.value = polls;
  } catch (error) {
    snackbar.value?.showMessage("Could not load total polls", "error");
  }
}

async function loadAllClasses() {
  try {
    const classes = await adminService.getAllClasses();
    totalClasses.value = classes.length;
    classList.value = classes;
    allClasses.value = classes;
  } catch (error) {
    snackbar.value?.showMessage("Could not load total classes", "error");
  }
}

function closeDialog() {
  showDialog.value = false;
  dialogType.value = '';
  selectedRole.value = '';
  userList.value = [];
  pollList.value = [];
  classList.value = [];
}

function getDialogIcon() {
  if (dialogType.value === 'users') {
    return selectedRole.value === 'Student' ? 'mdi-school' : 'mdi-account-tie';
  }
  if (dialogType.value === 'polls') return 'mdi-poll';
  if (dialogType.value === 'classes') return 'mdi-account-group';
  return 'mdi-information';
}

async function showUsers(role) {
  selectedRole.value = role;
  dialogType.value = 'users';
  showDialog.value = true;
  loading.value = true;
  
  try {
    const users = await adminService.fetchUsersByRole(role);
    
    
    if (role === 'Student') {
      for (const user of users) {
        try {
          user.enrolledClasses = await adminService.getUserClasses(user.id);
        } catch (error) {
          user.enrolledClasses = [];
        }
      }
    }
    
    userList.value = users;
  } catch (error) {
    snackbar.value?.showMessage(`Could not load ${role.toLowerCase()} users`, "error");
    userList.value = [];
  } finally {
    loading.value = false;
  }
}
function editUser(user) {
  editingUser.value = { ...user };
  showEditUserDialog.value = true;
}

async function saveUserEdit() {
  loading.value = true;
  try {
    await adminService.updateUser(editingUser.value.id, editingUser.value);
    snackbar.value?.showMessage("User updated successfully", "success");
    showEditUserDialog.value = false;
    if (dialogType.value === 'users') {
      await showUsers(selectedRole.value);
    }
  } catch (error) {
    snackbar.value?.showMessage(`Could not update user: ${error.message}`, "error");
  } finally {
    loading.value = false;
  }
}

async function deleteUser(userId) {
  if (!confirm('Are you sure you want to delete this user?')) return;
  loading.value = true;
  try {
    await adminService.deleteUser(userId);
    snackbar.value?.showMessage("User deleted successfully", "success");
    await loadDashboardStats();
    if (dialogType.value === 'users') {
      await showUsers(selectedRole.value);
    }
  } catch (error) {
    snackbar.value?.showMessage(`Could not delete user: ${error.message}`, "error");
  } finally {
    loading.value = false;
  }
}

async function removeStudentFromClass(classId, userId) {
  if (!confirm('Are you sure you want to remove this student from this class?')) return;
  loading.value = true;
  try {
    await adminService.removeStudentFromClass(classId, userId);
    snackbar.value?.showMessage("Student removed from class successfully", "success");
    if (showUserClassesDialog.value && selectedUser.value?.id === userId) {
      await showUserClasses(selectedUser.value);
    }
  } catch (error) {
    snackbar.value?.showMessage(`Could not remove student from class: ${error.message}`, "error");
  } finally {
    loading.value = false;
  }
}

async function addSelectedClassesToUser() {
  if (!selectedUser.value || selectedClassesForUser.value.length === 0) {
    snackbar.value?.showMessage("Please select at least one class.", "warning");
    return;
  }
  loading.value = true;
  try {
    for (const classId of selectedClassesForUser.value) {
      await adminService.addStudentToClass(classId, selectedUser.value.email);
    }
    snackbar.value?.showMessage(`User added to selected classes!`, "success");
    selectedClassesForUser.value = [];
    await showUserClasses(selectedUser.value);
  } catch (error) {
    snackbar.value?.showMessage(`Could not add user to classes: ${error.message}`, "error");
  } finally {
    loading.value = false;
  }
}

async function showUserClasses(user) {
  selectedUser.value = user;
  showUserClassesDialog.value = true;
  loading.value = true;
  try {
    userClasses.value = await adminService.getUserClasses(user.id);
  } catch (error) {
    snackbar.value?.showMessage("Could not load user classes", "error");
    userClasses.value = [];
  } finally {
    loading.value = false;
  }
}



async function showAllPolls() {
  dialogType.value = 'polls';
  showDialog.value = true;
  loading.value = true;
  
  try {
    const polls = await adminService.getAllPolls();
    pollList.value = polls;
  } catch (error) {
    snackbar.value?.showMessage("Could not load polls", "error");
    pollList.value = [];
  } finally {
    loading.value = false;
  }
}

async function createPoll() {
  loading.value = true;
  try {
    const currentUser = adminService.getCurrentUser();
    const pollPayload = {
      ...newPoll.value,
      createdBy: currentUser ? currentUser.email : 'admin@example.com',
      startDateTime: `${newPoll.value.startDate}T${newPoll.value.startTime}:00`,
      visibility: newPoll.value.classId ? 'Specific Classes' : 'All Participants',
      questions: newPoll.value.questions.map(q => ({
        ...q,
        options: q.type === 'Multiple Choice' ? q.options.filter(o => o.text.trim() !== '') : []
      }))
    };
    await pollService.addPoll(pollPayload);
    snackbar.value?.showMessage("Poll created successfully", "success");
    showCreatePollDialog.value = false;
    newPoll.value = {
      title: '', description: '', classId: null, anonymous: false,
      startDate: '', startTime: '', questions: [{ text: '', type: 'Multiple Choice', options: [{ text: '' }, { text: '' }] }]
    };
    await loadAllPolls();
  } catch (error) {
    snackbar.value?.showMessage(`Could not create poll: ${error.message}`, "error");
  } finally {
    loading.value = false;
  }
}

function addQuestion() {
  newPoll.value.questions.push({ text: '', type: 'Multiple Choice', options: [{ text: '' }, { text: '' }] });
}

function removeQuestion(index) {
  newPoll.value.questions.splice(index, 1);
}

function addOption(qIndex) {
  newPoll.value.questions[qIndex].options.push({ text: '' });
}

function removeOption(qIndex, oIndex) {
  newPoll.value.questions[qIndex].options.splice(oIndex, 1);
}

function editPoll(poll) {
  editingPoll.value = JSON.parse(JSON.stringify(poll));
  if (editingPoll.value.startDateTime) {
    const dt = new Date(editingPoll.value.startDateTime);
    editingPoll.value.startDate = dt.toISOString().split('T')[0];
    editingPoll.value.startTime = dt.toTimeString().split(' ')[0].substring(0, 5);
  } else {
    editingPoll.value.startDate = '';
    editingPoll.value.startTime = '';
  }
  showEditPollDialog.value = true;
}

async function savePollEdit() {
  loading.value = true;
  try {
    // Create a clean payload with proper structure
    const pollPayload = {
      id: editingPoll.value.id,
      title: editingPoll.value.title,
      description: editingPoll.value.description,
      startDateTime: `${editingPoll.value.startDate}T${editingPoll.value.startTime}:00`,
      visibility: editingPoll.value.classId ? 'Specific Classes' : 'All Participants',
      classId: editingPoll.value.classId,
      anonymous: editingPoll.value.anonymous,
      type: editingPoll.value.type || 'poll',
      // Ensure questions are properly structured
      questions: editingPoll.value.questions.map((q, index) => ({
        id: q.id, // Keep existing question ID if it exists
        text: q.text,
        type: q.type,
        order: index,
        options: q.type === 'Multiple Choice' ? 
          q.options.filter(o => o.text && o.text.trim() !== '').map((opt, optIndex) => ({
            id: opt.id, // Keep existing option ID if it exists
            text: opt.text.trim(),
            order: optIndex
          })) : []
      }))
    };
    
    console.log('Saving poll with payload:', pollPayload);
    
    await adminService.updatePoll(editingPoll.value.id, pollPayload);
    snackbar.value?.showMessage("Poll updated successfully", "success");
    showEditPollDialog.value = false;
    await loadAllPolls();
    if (dialogType.value === 'polls' && showDialog.value) {
      const polls = await adminService.getAllPolls();
      pollList.value = polls;
    }
    
  } catch (error) {
    console.error('Error updating poll:', error);
    snackbar.value?.showMessage(`Could not update poll: ${error.message}`, "error");
  } finally {
    loading.value = false;
  }
}
function addQuestionEdit() {
  editingPoll.value.questions.push({ text: '', type: 'Multiple Choice', options: [{ text: '' }, { text: '' }] });
}

function removeQuestionEdit(index) {
  editingPoll.value.questions.splice(index, 1);
}

function addOptionEdit(qIndex) {
  editingPoll.value.questions[qIndex].options.push({ text: '' });
}

function removeOptionEdit(qIndex, oIndex) {
  editingPoll.value.questions[qIndex].options.splice(oIndex, 1);
}

async function deletePoll(pollId) {
  if (!confirm('Are you sure you want to delete this poll?')) return;
  loading.value = true;
  try {
    await pollService.deletePoll(pollId);
    snackbar.value?.showMessage("Poll deleted successfully", "success");
    await loadAllPolls();
  } catch (error) {
    snackbar.value?.showMessage(`Could not delete poll: ${error.message}`, "error");
  } finally {
    loading.value = false;
  }
}

async function viewResults(poll) {
  selectedPoll.value = poll;
  showPollResultsDialog.value = true;
  await fetchPollResults(poll.id);
  if (refreshInterval) {
    clearInterval(refreshInterval);
  }
  refreshInterval = setInterval(() => fetchPollResults(poll.id), 10000);
}

async function fetchPollResults(pollId) {
  loadingResults.value = true;
  try {
    pollResults.value = await pollService.getPollResults(pollId);
  } catch (err) {
    snackbar.value?.showMessage('Failed to load poll results: ' + (err.message || 'Unknown error'), "error");
  } finally {
    loadingResults.value = false;
  }
}

watch(showPollResultsDialog, (newValue) => {
  if (!newValue && refreshInterval) {
    clearInterval(refreshInterval);
    refreshInterval = null;
    pollResults.value = null;
  }
});

function getBarColor(index) {
  const colors = ['primary', 'secondary', 'success', 'error', 'info', 'warning'];
  return colors[index % colors.length];
}

async function showAllClasses() {
  dialogType.value = 'classes';
  showDialog.value = true;
  loading.value = true;
  
  try {
    const classes = await adminService.getAllClasses();
    classList.value = classes;
  } catch (error) {
    snackbar.value?.showMessage("Could not load classes", "error");
    classList.value = [];
  } finally {
    loading.value = false;
  }
}

async function createClass() {
  loading.value = true;
  try {
    await adminService.createClass(newClass.value);
    snackbar.value?.showMessage("Class created successfully", "success");
    showCreateClassDialog.value = false;
    newClass.value = { name: '' };
    await loadAllClasses();
  } catch (error) {
    snackbar.value?.showMessage(`Could not create class: ${error.message}`, "error");
  } finally {
    loading.value = false;
  }
}

function editClass(cls) {
  editingClass.value = { ...cls };
  showEditClassDialog.value = true;
}

async function saveClassEdit() {
  loading.value = true;
  try {
    await adminService.updateClass(editingClass.value.id, editingClass.value);
    snackbar.value?.showMessage("Class updated successfully", "success");
    showEditClassDialog.value = false;
    await loadAllClasses();
  } catch (error) {
    snackbar.value?.showMessage(`Could not update class: ${error.message}`, "error");
  } finally {
    loading.value = false;
  }
}

async function deleteClass(classId) {
  if (!confirm('Are you sure you want to delete this class? This will also remove all associated students.')) return;
  loading.value = true;
  try {
    await adminService.deleteClass(classId);
    snackbar.value?.showMessage("Class deleted successfully", "success");
    await loadAllClasses();
  }
  catch (error) {
    snackbar.value?.showMessage(`Could not delete class: ${error.message}`, "error");
  } finally {
    loading.value = false;
  }
}







function formatDate(dateString) {
  return adminService.formatDate(dateString);
}

function formatDateTime(dateString) {
  if (!dateString) return 'N/A';
  try {
    return new Date(dateString).toLocaleString();
  } catch (error) {
    return 'Invalid Date';
  }
}

function getSubRoleColor(subRole) {
  return adminService.getSubRoleColor(subRole);
}
</script>

<style scoped>
.stats-card {
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}

.stats-number {
  font-size: 2.5rem;
  font-weight: bold;
  color: #1976d2;
}

.stats-label {
  font-size: 0.9rem;
  color: #666;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.clickable {
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
}

.clickable:hover {
  transform: translateY(-5px);
  box-shadow: 0 8px 20px rgba(0,0,0,0.2);
}

.modal-card {
  border-radius: 0;
  overflow: hidden;
}

.modal-header {
  background-color: #1976d2;
  color: white;
  padding: 20px 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 1.5rem;
  flex-shrink: 0; 
}

.header-content {
  display: flex;
  align-items: center;
}

.modal-title {
  font-size: 1.4rem;
  font-weight: 500;
}

.modal-content {
  padding: 24px;
  background-color: #f8f9fa;
  flex-grow: 1; 
  overflow-y: auto; 
}

.v-data-table {
  border-radius: 8px;
  overflow: hidden;
  background-color: white;
  box-shadow: 0 2px 10px rgba(0,0,0,0.08);
}

.text-primary {
  color: #1976d2 !important;
  font-weight: 500;
}

.border {
  border: 1px solid #e0e0e0;
  border-radius: 8px;
}
</style>