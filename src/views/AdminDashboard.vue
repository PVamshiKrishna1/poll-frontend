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

    <!-- Suspended Users Section -->
    <v-row class="mb-4" v-if="suspendedUsersCount > 0">
      <v-col cols="12">
        <v-alert type="warning" dismissible>
          <v-row align="center">
            <v-col>
              <strong>{{ suspendedUsersCount }} suspended user(s)</strong> need attention.
            </v-col>
            <v-col cols="auto">
              <v-btn size="small" color="warning" @click="showSuspendedUsers">
                <v-icon left>mdi-account-off</v-icon> View Suspended
              </v-btn>
            </v-col>
          </v-row>
        </v-alert>
      </v-col>
    </v-row>

    <v-row class="mb-4">
      <v-col cols="12" md="12">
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
              <v-btn icon size="small" color="error" @click="suspendUser(item)">
                <v-icon>mdi-account-cancel</v-icon>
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
                {{ getVisibilityDisplay(item) }}
              </v-chip>
            </template>

            <template v-slot:item.actions="{ item }">
              <v-btn icon size="small" @click="editPoll(item)">
                <v-icon>mdi-pencil</v-icon>
              </v-btn>
              <v-btn icon size="small" color="error" @click="deletePoll(item.id)">
                <v-icon>mdi-delete</v-icon>
              </v-btn>
            </template>
          </v-data-table>

          <v-data-table
            v-if="dialogType === 'suspended'"
            :headers="suspendedUserHeaders"
            :items="suspendedUserList"
            :loading="loading"
            class="elevation-1"
            :items-per-page="10"
          >
            <template v-slot:item.suspendedAt="{ item }">
              <v-chip size="small" color="error" variant="outlined">
                {{ formatDateTime(item.suspendedAt) }}
              </v-chip>
            </template>

            <template v-slot:item.email="{ item }">
              <span class="text-primary">{{ item.email }}</span>
            </template>

            <template v-slot:item.role="{ item }">
              <v-chip
                size="small"
                :color="item.role === 'Student' ? 'blue' : 'green'"
                variant="tonal"
              >
                {{ item.role }}
              </v-chip>
            </template>

            <template v-slot:item.actions="{ item }">
              <v-btn icon size="small" color="success" @click="restoreUser(item)">
                <v-icon>mdi-account-check</v-icon>
              </v-btn>
            </template>
          </v-data-table>

          <div v-if="dialogType === 'classes'">
            <div class="d-flex align-center mb-3">
              <v-switch
                v-model="showArchivedClasses"
                @change="toggleArchivedClasses"
                :label="showArchivedClasses ? 'Showing All Classes' : 'Showing Active Classes Only'"
                color="primary"
                hide-details
              ></v-switch>
              <v-spacer></v-spacer>
              <v-chip 
                :color="showArchivedClasses ? 'warning' : 'success'"
                size="small"
                variant="outlined"
              >
                {{ showArchivedClasses ? `${classList.length} Total Classes` : `${classList.length} Active Classes` }}
              </v-chip>
            </div>

            <v-data-table
              :headers="classHeadersWithStatus"
              :items="classList"
              :loading="loading"
              class="elevation-1"
              :items-per-page="10"
            >
              <template v-slot:item.status="{ item }">
                <v-chip
                  :color="item.isActive ? 'success' : 'warning'"
                  size="small"
                  variant="outlined"
                >
                  {{ item.isActive ? 'Active' : 'Archived' }}
                </v-chip>
              </template>

              <template v-slot:item.studentCount="{ item }">
                {{ item.students?.length || 0 }}
              </template>

              <template v-slot:item.createdAt="{ item }">
                {{ formatDate(item.createdAt) }}
              </template>

              <template v-slot:item.archivedAt="{ item }">
                {{ item.archivedAt ? formatDate(item.archivedAt) : 'N/A' }}
              </template>

              <template v-slot:item.actions="{ item }">
                <v-btn icon size="small" @click="editClass(item)" :disabled="!item.isActive">
                  <v-icon>mdi-pencil</v-icon>
                </v-btn>
                <v-btn 
                  v-if="item.isActive"
                  icon 
                  size="small" 
                  color="orange" 
                  @click="archiveClass(item)"
                >
                  <v-icon>mdi-archive</v-icon>
                </v-btn>
                <v-btn 
                  v-else
                  icon 
                  size="small" 
                  color="success" 
                  @click="restoreClass(item)"
                  :title="'Restore Class'"
                >
                  <v-icon>mdi-restore</v-icon>
                </v-btn>
              </template>
            </v-data-table>
          </div>
        </v-card-text>
      </v-card>
    </v-dialog>

    <v-dialog v-model="showEditUserDialog" max-width="500px">
      <v-card>
        <v-card-title>Edit Instructors Name</v-card-title>
        <v-card-text>
          <v-text-field v-model="editingUser.firstName" label="First Name" outlined></v-text-field>
          <v-text-field v-model="editingUser.lastName" label="Last Name" outlined></v-text-field>
           </v-card-text>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn @click="showEditUserDialog = false">Cancel</v-btn>
          <v-btn color="primary" @click="saveUserEdit">Save</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>



    <v-dialog v-model="showEditPollDialog" max-width="600px">
      <v-card>
        <v-card-title>Edit Poll - Limited Admin Access</v-card-title>
        <v-card-text>
          <v-alert v-if="pollHasResponses" type="info" class="mb-4">
            <strong>Limited editing:</strong> This poll has responses. You can only edit basic information.
          </v-alert>
          
          <v-text-field v-model="editingPoll.title" label="Poll Title" outlined></v-text-field>
          <v-textarea v-model="editingPoll.description" label="Description" outlined></v-textarea>
          <v-text-field v-model="editingPoll.startDate" label="Start Date" type="date" outlined></v-text-field>
          <v-text-field v-model="editingPoll.startTime" label="Start Time" type="time" outlined></v-text-field>
          <v-select
              v-model="editingPoll.classId"
              :items="[{id: null, name: 'All Participants'}, ...allClasses]"
              item-title="name"
              item-value="id"
              label="Visibility"
              outlined
            ></v-select>

          <div v-if="!pollHasResponses">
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
          </div>
          
          <div v-else>
            <h4 class="mt-4">Questions (View Only)</h4>
            <div v-for="(question, qIndex) in editingPoll.questions" :key="qIndex" class="mb-4 pa-3 border rounded grey lighten-4">
              <strong>{{ qIndex + 1 }}. {{ question.text }}</strong>
              <div v-if="question.options && question.options.length" class="ml-4 mt-2">
                <div v-for="(option, oIndex) in question.options" :key="oIndex" class="text-body-2">
                  {{ String.fromCharCode(65 + oIndex) }}. {{ option.text }}
                </div>
              </div>
            </div>
            <v-alert type="warning" class="mt-3">
              Questions and options cannot be modified because this poll has responses.
            </v-alert>
          </div>
        </v-card-text>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn @click="showEditPollDialog = false">Cancel</v-btn>
          <v-btn color="primary" @click="savePollEdit">Save Changes</v-btn>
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

    <!-- Warning Dialog for Archive/Suspend Actions -->
    <v-dialog v-model="showWarningDialog" max-width="500px">
      <v-card>
        <v-card-title class="text-h5 error--text">
          <v-icon color="error" class="mr-2">mdi-alert</v-icon>
          {{ warningDialog.title }}
        </v-card-title>
        
        <v-card-text>
          <div class="mb-3">{{ warningDialog.message }}</div>
          
          <v-alert v-if="warningDialog.impact.length > 0" type="warning" class="mb-3">
            <div class="font-weight-bold mb-2">This action will affect:</div>
            <ul class="ml-4">
              <li v-for="impact in warningDialog.impact" :key="impact">{{ impact }}</li>
            </ul>
          </v-alert>

          <v-alert v-if="warningDialog.cannotProceed" type="error" class="mb-3">
            <div class="font-weight-bold">❌ Cannot proceed!</div>
            <div>{{ warningDialog.reason }}</div>
          </v-alert>

          <div v-if="!warningDialog.cannotProceed && warningDialog.requireConfirmation" class="mt-4">
            <v-text-field
              v-model="confirmationText"
              :label="`Type '${warningDialog.confirmationWord}' to confirm`"
              outlined
              dense
            ></v-text-field>
          </div>
        </v-card-text>

        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn @click="closeWarningDialog">Cancel</v-btn>
          <v-btn 
            v-if="!warningDialog.cannotProceed"
            :color="warningDialog.actionColor" 
            :disabled="warningDialog.requireConfirmation && confirmationText !== warningDialog.confirmationWord"
            @click="executeWarningAction"
          >
            {{ warningDialog.actionText }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-overlay :value="loading">
      <v-progress-circular indeterminate size="64"></v-progress-circular>
    </v-overlay>
  </v-container>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed, watch } from "vue";
import Snackbar from "../components/Snackbar.vue";
import adminService from "../services/AdminServices";
import pollService from "../services/PollServices";
import classService from "../services/ClassServices";

const snackbar = ref(null);
const studentCount = ref(0);
const instructorCount = ref(0);
const totalPolls = ref(0);
const totalClasses = ref(0);
const suspendedUsersCount = ref(0);

const selectedUser = ref(null);
const showUserClassesDialog = ref(false);
const userClasses = ref([]);
const selectedClassesForUser = ref([]);
const allClasses = ref([]);

// Class students dialog variables
const selectedClass = ref(null);
const selectedClassStudents = ref([]);
const showViewClassStudentsDialog = ref(false);
const selectedStudentsToAdd = ref([]);
const availableStudents = ref([]);

const showDialog = ref(false);
const dialogType = ref('');
const selectedRole = ref('');
const userList = ref([]);
const pollList = ref([]);
const classList = ref([]);
const suspendedUserList = ref([]);
const loading = ref(false);

const showEditUserDialog = ref(false);
const editingUser = ref({});

const showEditPollDialog = ref(false);
const editingPoll = ref({});
const pollHasResponses = ref(false);
let pollsRefreshInterval = null;

const showCreateClassDialog = ref(false);
const newClass = ref({ name: '' });

const showEditClassDialog = ref(false);
const editingClass = ref({});
const showArchivedClasses = ref(false);

// Warning dialog state
const showWarningDialog = ref(false);
const confirmationText = ref('');
const warningDialog = ref({
  title: '',
  message: '',
  impact: [],
  cannotProceed: false,
  reason: '',
  requireConfirmation: false,
  confirmationWord: '',
  actionText: '',
  actionColor: 'warning',
  action: null,
  actionData: null
});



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

const suspendedUserHeaders = ref([
  { title: 'First Name', key: 'firstName' },
  { title: 'Last Name', key: 'lastName' },
  { title: 'Email', key: 'email' },
  { title: 'Role', key: 'role' },
  { title: 'Suspended At', key: 'suspendedAt' },
  { title: 'Actions', key: 'actions', sortable: false }
]);

const classHeadersWithStatus = computed(() => [
  { title: 'Class Name', key: 'name' },
  { title: 'Status', key: 'status' },
  { title: 'Total Students', key: 'studentCount' },
  { title: 'Created', key: 'createdAt' },
  ...(showArchivedClasses.value ? [{ title: 'Archived', key: 'archivedAt' }] : []),
  { title: 'Actions', key: 'actions', sortable: false }
]);

const dialogTitle = computed(() => {
  if (dialogType.value === 'users') return `${selectedRole.value}s (${userList.value.length})`;
  if (dialogType.value === 'polls') return `All Polls (${pollList.value.length})`;
  if (dialogType.value === 'classes') return `All Classes (${classList.value.length})`;
  if (dialogType.value === 'suspended') return `Suspended Users (${suspendedUserList.value.length})`;
  return '';
});



onMounted(() => {
  loadDashboardStats();
  loadAllPolls();
  loadAllClasses();
  loadSuspendedUsersCount();
});

onUnmounted(() => {
  // Clean up polls auto-refresh interval on component unmount
  if (pollsRefreshInterval) {
    clearInterval(pollsRefreshInterval);
    pollsRefreshInterval = null;
  }
});

// Watch for dialog type changes to clean up polls auto-refresh
watch(dialogType, (newType, oldType) => {
  if (oldType === 'polls' && newType !== 'polls' && pollsRefreshInterval) {
    clearInterval(pollsRefreshInterval);
    pollsRefreshInterval = null;
  }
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

async function loadSuspendedUsersCount() {
  try {
    const suspendedUsers = await adminService.getSuspendedUsers();
    suspendedUsersCount.value = suspendedUsers.length;
  } catch (error) {
    suspendedUsersCount.value = 0;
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

async function loadAllClasses(includeArchived = false) {
  try {
    const classes = await adminService.getAllClasses(includeArchived);
    if (!includeArchived) {
      // Only count active classes for the dashboard stats
      totalClasses.value = classes.filter(c => c.isActive !== false).length;
    }
    classList.value = classes;
    allClasses.value = classes;
  } catch (error) {
    snackbar.value?.showMessage("Could not load classes", "error");
  }
}

async function toggleArchivedClasses() {
  loading.value = true;
  await loadAllClasses(showArchivedClasses.value);
  loading.value = false;
}

async function restoreClass(classData) {
  showWarning({
    title: 'Restore Class',
    message: `Are you sure you want to restore "${classData.name}"?`,
    impact: [
      'Class will be moved back to active classes',
      'Class will be available for new enrollments',
      'All existing student memberships will remain intact'
    ],
    requireConfirmation: true,
    confirmationWord: 'RESTORE',
    actionText: 'Restore Class',
    actionColor: 'success',
    action: async (cls) => {
      try {
        loading.value = true;
        await adminService.restoreClass(cls.id);
        snackbar.value?.showMessage("Class restored successfully", "success");
        await loadAllClasses(showArchivedClasses.value);
        await loadDashboardStats();
      } catch (error) {
        snackbar.value?.showMessage(`Could not restore class: ${error.message}`, "error");
      } finally {
        loading.value = false;
      }
    },
    actionData: classData
  });
}

function closeDialog() {
  // Clear polls auto-refresh when closing dialog
  if (pollsRefreshInterval) {
    clearInterval(pollsRefreshInterval);
    pollsRefreshInterval = null;
  }
  
  showDialog.value = false;
  dialogType.value = '';
  selectedRole.value = '';
  userList.value = [];
  pollList.value = [];
  classList.value = [];
  suspendedUserList.value = [];
}

function getDialogIcon() {
  if (dialogType.value === 'users') {
    return selectedRole.value === 'Student' ? 'mdi-school' : 'mdi-account-tie';
  }
  if (dialogType.value === 'polls') return 'mdi-poll';
  if (dialogType.value === 'classes') return 'mdi-account-group';
  if (dialogType.value === 'suspended') return 'mdi-account-off';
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

async function suspendUser(user) {
  loading.value = true;
  try {
    // Check if user has poll responses or created polls
    let userActivity = [];
    
    if (user.role === 'Student') {
      // Check for poll responses (this would need a backend endpoint)
      try {
        const responses = await adminService.getUserResponses(user.id);
        if (responses?.length > 0) {
          userActivity.push(`${responses.length} poll responses`);
        }
      } catch (error) {
        // If endpoint doesn't exist, assume no responses
      }
    } else if (user.role === 'Instructor') {
      // Check for created polls
      try {
        const createdPolls = await adminService.getPollsByUser(user.email);
        if (createdPolls?.length > 0) {
          userActivity.push(`${createdPolls.length} created polls`);
        }
      } catch (error) {
        // If endpoint doesn't exist, assume no polls
      }
    }

    if (userActivity.length > 0) {
      showWarning({
        title: 'Cannot Suspend User',
        message: `This user cannot be suspended because they have academic data.`,
        impact: userActivity,
        cannotProceed: true,
        reason: 'Users with poll responses or created polls cannot be suspended to preserve academic data integrity.',
        actionText: '',
        actionColor: 'error'
      });
      return;
    }

    // If no activity, allow suspension with confirmation
    showWarning({
      title: 'Suspend User',
      message: `Are you sure you want to suspend ${user.firstName} ${user.lastName}?`,
      impact: [
        'User will be unable to log in',
        'User will be hidden from active users list', 
        'No academic data will be lost (user has no activity)',
        'You can reactivate them later if needed'
      ],
      requireConfirmation: true,
      confirmationWord: 'SUSPEND',
      actionText: 'Suspend User',
      actionColor: 'warning',
      action: async (userData) => {
        try {
          loading.value = true;
          await adminService.suspendUser(userData.id);
          snackbar.value?.showMessage("User suspended successfully", "success");
          await loadDashboardStats();
          await loadSuspendedUsersCount();
          if (dialogType.value === 'users') {
            await showUsers(selectedRole.value);
          }
        } catch (error) {
          snackbar.value?.showMessage(`Could not suspend user: ${error.message}`, "error");
        } finally {
          loading.value = false;
        }
      },
      actionData: user
    });

  } catch (error) {
    snackbar.value?.showMessage(`Could not check user status: ${error.message}`, "error");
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

async function addSelectedStudentsToClass() {
  if (!selectedClass.value || selectedStudentsToAdd.value.length === 0) {
    snackbar.value?.showMessage("Please select at least one student.", "warning");
    return;
  }
  loading.value = true;
  try {
    for (const studentId of selectedStudentsToAdd.value) {
      const student = availableStudents.value.find(s => s.id === studentId);
      if (student) {
        await adminService.addStudentToClass(selectedClass.value.id, student.email);
      }
    }
    snackbar.value?.showMessage(`Students added to class successfully!`, "success");
    selectedStudentsToAdd.value = [];
    await showClassStudents(selectedClass.value);
  } catch (error) {
    snackbar.value?.showMessage(`Could not add students to class: ${error.message}`, "error");
  } finally {
    loading.value = false;
  }
}

async function showClassStudents(classItem) {
  selectedClass.value = classItem;
  showViewClassStudentsDialog.value = true;
  loading.value = true;
  try {
    // Load students in this class
    selectedClassStudents.value = classItem.students || [];
    
    // Load all students for adding
    const allStudents = await adminService.fetchUsersByRole('Student');
    availableStudents.value = allStudents.filter(student => 
      !selectedClassStudents.value.some(enrolled => enrolled.id === student.id)
    );
  } catch (error) {
    snackbar.value?.showMessage("Could not load class students", "error");
    selectedClassStudents.value = [];
    availableStudents.value = [];
  } finally {
    loading.value = false;
  }
}

async function showSuspendedUsers() {
  dialogType.value = 'suspended';
  showDialog.value = true;
  loading.value = true;
  
  try {
    const users = await adminService.getSuspendedUsers();
    suspendedUserList.value = users;
  } catch (error) {
    snackbar.value?.showMessage("Could not load suspended users", "error");
    suspendedUserList.value = [];
  } finally {
    loading.value = false;
  }
}

async function restoreUser(user) {
  showWarning({
    title: 'Restore User Account',
    message: `Are you sure you want to restore ${user.firstName} ${user.lastName}'s account?`,
    impact: [
      'User will be able to log in again',
      'User will appear in active users list',
      'User will regain access to all their previous content'
    ],
    requireConfirmation: true,
    confirmationWord: 'RESTORE',
    actionText: 'Restore User',
    actionColor: 'success',
    action: async (userData) => {
      try {
        loading.value = true;
        await adminService.restoreUser(userData.id);
        snackbar.value?.showMessage("User restored successfully", "success");
        await loadDashboardStats();
        await loadSuspendedUsersCount();
        if (dialogType.value === 'suspended') {
          await showSuspendedUsers();
        }
      } catch (error) {
        snackbar.value?.showMessage(`Could not restore user: ${error.message}`, "error");
      } finally {
        loading.value = false;
      }
    },
    actionData: user
  });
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
    
    // Start auto-refresh for polls every 10 seconds
    if (pollsRefreshInterval) {
      clearInterval(pollsRefreshInterval);
    }
    pollsRefreshInterval = setInterval(async () => {
      try {
        const updatedPolls = await adminService.getAllPolls();
        pollList.value = updatedPolls;
      } catch (error) {
        console.log('Auto-refresh failed:', error);
      }
    }, 10000);
    
  } catch (error) {
    snackbar.value?.showMessage("Could not load polls", "error");
    pollList.value = [];
  } finally {
    loading.value = false;
  }
}



async function editPoll(poll) {
  editingPoll.value = JSON.parse(JSON.stringify(poll));
  if (editingPoll.value.startDateTime) {
    const dt = new Date(editingPoll.value.startDateTime);
    editingPoll.value.startDate = dt.toISOString().split('T')[0];
    editingPoll.value.startTime = dt.toTimeString().split(' ')[0].substring(0, 5);
  } else {
    editingPoll.value.startDate = '';
    editingPoll.value.startTime = '';
  }
  
  // Map visibility string to classId for the edit dialog
  if (poll.visibility && poll.visibility !== 'All Participants') {
    const matchingClass = allClasses.value.find(cls => 
      cls.name.toLowerCase().trim() === poll.visibility.toLowerCase().trim()
    );
    editingPoll.value.classId = matchingClass ? matchingClass.id : null;
  } else {
    editingPoll.value.classId = null;
  }
  
  // Check if poll has responses to determine editing limitations
  try {
    const results = await pollService.getPollResults(poll.id);
    pollHasResponses.value = results?.responses?.length > 0 || results?.totalResponses > 0;
  } catch (error) {
    // If we can't check responses, assume no responses for editing
    pollHasResponses.value = false;
  }
  
  showEditPollDialog.value = true;
}

async function savePollEdit() {
  loading.value = true;
  try {
    // Map classId back to visibility string for consistency with the system
    let visibility = 'All Participants';
    if (editingPoll.value.classId) {
      const selectedClass = allClasses.value.find(cls => cls.id === editingPoll.value.classId);
      visibility = selectedClass ? selectedClass.name : 'All Participants';
    }
    
    const pollPayload = {
      id: editingPoll.value.id,
      title: editingPoll.value.title,
      description: editingPoll.value.description,
      startDateTime: `${editingPoll.value.startDate}T${editingPoll.value.startTime}:00`,
      visibility: visibility,
      classId: editingPoll.value.classId
    };
    
    // Only include questions and options if poll has no responses
    if (!pollHasResponses.value) {
      pollPayload.questions = editingPoll.value.questions.map((q, index) => ({
        id: q.id, 
        text: q.text,
        type: q.type,
        order: index,
        options: q.type === 'Multiple Choice' ? 
          q.options.filter(o => o.text && o.text.trim() !== '').map((opt, optIndex) => ({
            id: opt.id, 
            text: opt.text.trim(),
            order: optIndex
          })) : []
      }));
    }
    
    console.log('Saving poll with limited admin payload:', pollPayload);
    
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

// Helper functions for warning dialog
function showWarning(config) {
  warningDialog.value = { ...warningDialog.value, ...config };
  confirmationText.value = '';
  showWarningDialog.value = true;
}

function closeWarningDialog() {
  showWarningDialog.value = false;
  confirmationText.value = '';
  warningDialog.value.action = null;
  warningDialog.value.actionData = null;
}

async function executeWarningAction() {
  if (warningDialog.value.action && typeof warningDialog.value.action === 'function') {
    await warningDialog.value.action(warningDialog.value.actionData);
  }
  closeWarningDialog();
}

async function archivePoll(poll) {
  loading.value = true;
  try {
    // Check if poll has responses
    const results = await pollService.getPollResults(poll.id);
    const hasResponses = results?.responses?.length > 0;
    
    if (hasResponses) {
      showWarning({
        title: 'Cannot Archive Poll',
        message: `This poll cannot be archived because it has active data.`,
        impact: [
          `${results.responses.length} student responses would be affected`,
          `Response data from ${results.uniqueUsers || 'multiple'} users`,
          `Poll results and analytics would be lost`
        ],
        cannotProceed: true,
        reason: 'Polls with student responses cannot be archived to preserve academic data integrity.',
        actionText: '',
        actionColor: 'error'
      });
      return;
    }

    // If no responses, allow archiving with confirmation
    showWarning({
      title: 'Archive Poll',
      message: `Are you sure you want to archive "${poll.title}"?`,
      impact: [
        'Poll will be hidden from active polls list',
        'No student responses will be lost (poll has no responses)',
        'You can restore it later if needed'
      ],
      requireConfirmation: true,
      confirmationWord: 'ARCHIVE',
      actionText: 'Archive Poll',
      actionColor: 'orange',
      action: async (pollData) => {
        try {
          loading.value = true;
          await adminService.archivePoll(pollData.id);
          snackbar.value?.showMessage("Poll archived successfully", "success");
          await loadAllPolls();
        } catch (error) {
          snackbar.value?.showMessage(`Could not archive poll: ${error.message}`, "error");
        } finally {
          loading.value = false;
        }
      },
      actionData: poll
    });

  } catch (error) {
    snackbar.value?.showMessage(`Could not check poll status: ${error.message}`, "error");
  } finally {
    loading.value = false;
  }
}

async function deletePoll(pollId) {
  loading.value = true;
  try {
    // Check if poll has responses first
    const results = await pollService.getPollResults(pollId);
    const hasResponses = results?.responses?.length > 0 || results?.totalResponses > 0;
    
    if (hasResponses) {
      showWarning({
        title: 'Cannot Delete Poll',
        message: `This poll cannot be deleted because it has student responses.`,
        impact: [
          `${results.responses?.length || results.totalResponses} student responses would be lost`,
          `Response data from ${results.uniqueUsers || 'multiple'} users would be permanently removed`,
          `Academic data integrity would be compromised`
        ],
        cannotProceed: true,
        reason: 'Polls with student responses cannot be deleted to preserve academic data integrity. Consider archiving instead.',
        actionText: '',
        actionColor: 'error'
      });
      return;
    }

    // If no responses, allow deletion with confirmation
    showWarning({
      title: 'Delete Poll',
      message: `Are you sure you want to permanently delete this poll?`,
      impact: [
        'Poll will be permanently removed',
        'No student responses will be lost (poll has no responses)',
        'This action cannot be undone'
      ],
      requireConfirmation: true,
      confirmationWord: 'DELETE',
      actionText: 'Delete Poll',
      actionColor: 'error',
      action: async (id) => {
        try {
          loading.value = true;
          await adminService.deletePoll(id);
          snackbar.value?.showMessage("Poll deleted successfully", "success");
          await loadAllPolls();
          if (dialogType.value === 'polls' && showDialog.value) {
            const polls = await adminService.getAllPolls();
            pollList.value = polls;
          }
        } catch (error) {
          snackbar.value?.showMessage(`Could not delete poll: ${error.message}`, "error");
        } finally {
          loading.value = false;
        }
      },
      actionData: pollId
    });

  } catch (error) {
    snackbar.value?.showMessage(`Could not check poll status: ${error.message}`, "error");
  } finally {
    loading.value = false;
  }
}

function getVisibilityDisplay(poll) {
  // First try to use classId if it exists
  if (poll.classId) {
    const assignedClass = allClasses.value.find(cls => cls.id === poll.classId);
    return assignedClass ? assignedClass.name : 'All Participants';
  }
  
  // Fallback to visibility field if classId doesn't exist
  if (poll.visibility && poll.visibility !== 'All Participants') {
    return poll.visibility;
  }
  
  return 'All Participants';
}

async function showAllClasses() {
  dialogType.value = 'classes';
  showDialog.value = true;
  showArchivedClasses.value = false; // Reset toggle to show active only
  loading.value = true;
  
  try {
    await loadAllClasses(false); // Load active classes only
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
    await loadDashboardStats();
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
    await loadDashboardStats();
  } catch (error) {
    snackbar.value?.showMessage(`Could not update class: ${error.message}`, "error");
  } finally {
    loading.value = false;
  }
}

async function archiveClass(classData) {
  loading.value = true;
  try {
    const studentCount = classData.students?.length || 0;
    
    if (studentCount > 0) {
      showWarning({
        title: 'Cannot Archive Class',
        message: `This class cannot be archived because it has enrolled students.`,
        impact: [
          `${studentCount} enrolled students would be affected`,
          'Students would lose access to class-related content',
          'Class enrollment data would be lost'
        ],
        cannotProceed: true,
        reason: 'Please remove all students from the class first, then try archiving again.',
        actionText: '',
        actionColor: 'error'
      });
      return;
    }

    // If no students, allow archiving with confirmation
    showWarning({
      title: 'Archive Class',
      message: `Are you sure you want to archive "${classData.name}"?`,
      impact: [
        'Class will be hidden from active classes list',
        'No student data will be lost (class has no students)',
        'You can restore it later if needed'
      ],
      requireConfirmation: true,
      confirmationWord: 'ARCHIVE',
      actionText: 'Archive Class',
      actionColor: 'orange',
      action: async (cls) => {
        try {
          loading.value = true;
          await adminService.archiveClass(cls.id);
          snackbar.value?.showMessage("Class archived successfully", "success");
          await loadAllClasses(showArchivedClasses.value);
        } catch (error) {
          snackbar.value?.showMessage(`Could not archive class: ${error.message}`, "error");
        } finally {
          loading.value = false;
        }
      },
      actionData: classData
    });

  } catch (error) {
    snackbar.value?.showMessage(`Could not check class status: ${error.message}`, "error");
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