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
                <v-card class="class-card" elevation="2" outlined>
                  <v-card-title class="text-h6 d-flex justify-space-between align-center">
                    <div>{{ cls.name }}</div>
                    <div class="grey--text text--darken-1">No.of Students: {{ cls.students?.length || 0 }}</div>
                  </v-card-title>
                  <v-card-actions>
                    <v-btn small outlined @click="editClass(cls)">Edit</v-btn>
                    <v-btn small outlined color="error" @click="deleteClass(cls.id)">Delete</v-btn>
                    <v-btn small color="primary" @click="showAddStudentDialogFn(cls)">Add Students</v-btn>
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
  import { ref, onMounted } from 'vue'
  import { useRouter } from 'vue-router'
  import classService from '../services/ClassServices'
  import userService from '../services/UserServices'
  
  const drawer = ref(false)
  const router = useRouter()
  
  function navigateTo(view) {
    drawer.value = false
    
    if (view === 'poll-quiz') {
      router.push({ name: 'instructorDashboard' })
    }
    
  }
  
  const classes = ref([])
  const showCreateClassDialog = ref(false)
  const newClass = ref({ id: null, name: '' })
  const editingClassId = ref(null)
  const showAddStudentDialog = ref(false)
  const selectedClassForStudent = ref(null)
  const availableStudents = ref([])
  const selectedStudentEmailsToAdd = ref([])
  const loading = ref(false)
  const errorSnackbar = ref(false)
  const successSnackbar = ref(false)
  const errorMessage = ref('')
  const successMessage = ref('')
  
  function showError(msg) {
    errorMessage.value = msg
    errorSnackbar.value = true
  }
  
  function showSuccess(msg) {
    successMessage.value = msg
    successSnackbar.value = true
  }
  
  async function loadClasses() {
    loading.value = true
    try {
      classes.value = await classService.getClasses()
      showSuccess('Classes loaded successfully!')
    } catch (err) {
      showError('Failed to load classes: ' + (err.message || 'Unknown error'))
    } finally {
      loading.value = false
    }
  }
  
  async function loadAvailableStudents() {
    try {
      const students = await userService.getAllStudents()
      availableStudents.value = students
    } catch (err) {
      showError('Failed to load available students: ' + (err.message || 'Unknown error'))
    }
  }
  
  async function saveClass() {
    if (!newClass.value.name.trim()) {
      showError('Class name cannot be empty.')
      return
    }
    loading.value = true
    try {
      if (editingClassId.value) {
        // Update existing class
        await classService.updateClass(editingClassId.value, newClass.value.name)
        showSuccess('Class updated successfully!')
      } else {
        // Create new class
        await classService.createClass(newClass.value.name)
        showSuccess('Class created successfully!')
      }
      await loadClasses()
      cancelClassCreation()
    } catch (err) {
      showError('Failed to save class: ' + (err.response?.data?.message || err.message || 'Unknown error'))
    } finally {
      loading.value = false
    }
  }
  
  function cancelClassCreation() {
    showCreateClassDialog.value = false
    newClass.value = { id: null, name: '' }
    editingClassId.value = null
  }
  
  function editClass(cls) {
    editingClassId.value = cls.id
    newClass.value = { id: cls.id, name: cls.name }
    showCreateClassDialog.value = true
  }
  
  async function deleteClass(id) {
    if (!confirm('Are you sure you want to delete this class? This will also remove all associated students.')) return
    loading.value = true
    try {
      await classService.deleteClass(id)
      showSuccess('Class deleted successfully!')
      await loadClasses()
    } catch (err) {
      showError('Failed to delete class: ' + (err.response?.data?.message || err.message || 'Unknown error'))
    } finally {
      loading.value = false
    }
  }
  
  function showAddStudentDialogFn(cls) {
    selectedClassForStudent.value = cls
    selectedStudentEmailsToAdd.value = []
    showAddStudentDialog.value = true
    loadAvailableStudents()
  }
  
  async function addSelectedStudentsToClass() {
    if (!selectedClassForStudent.value || selectedStudentEmailsToAdd.value.length === 0) {
      showError('Please select at least one student.')
      return
    }
  
    loading.value = true
    try {
      for (const email of selectedStudentEmailsToAdd.value) {
        await classService.addStudentToClass(selectedClassForStudent.value.id, email)
      }
      showSuccess(`Selected students added to ${selectedClassForStudent.value.name}!`)
      await loadClasses()
      cancelAddStudent()
    } catch (err) {
      showError('Failed to add students: ' + (err.response?.data?.message || err.message || 'Unknown error'))
    } finally {
      loading.value = false
    }
  }
  
  async function removeStudent(classId, userId) {
    if (!confirm('Are you sure you want to remove this student from the class?')) return
    loading.value = true
    try {
      await classService.removeStudentFromClass(classId, userId)
      showSuccess('Student removed successfully!')
      await loadClasses()
    } catch (err) {
      showError('Failed to remove student: ' + (err.response?.data?.message || err.message || 'Unknown error'))
    } finally {
      loading.value = false
    }
  }
  
  function cancelAddStudent() {
    showAddStudentDialog.value = false
    selectedClassForStudent.value = null
    selectedStudentEmailsToAdd.value = []
  }
  
  onMounted(() => {
    loadClasses()
    loadAvailableStudents()
  })
  </script>
  
<style scoped>
.section-block {
  border-radius: 8px;
}

.v-card {
  padding: 12px !important;
}

.v-card-title {
  font-weight: 600;
  font-size: 1.1rem;
}

.v-card-actions {
  padding-top: 8px !important;
}
</style>