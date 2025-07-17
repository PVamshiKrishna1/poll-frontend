<template>
  <div class="profile-wrapper">
    <h2 class="profile-title">User Profile</h2>

    <div v-if="isLoading" class="status">Loading profile...</div>
    <div v-else-if="errorMessage" class="status error">{{ errorMessage }}</div>

    <div v-else class="profile-grid">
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
</template>

<script setup>
import { ref, onMounted } from 'vue'
import UserServices from '../services/UserServices'
import { computed } from 'vue'


const user = ref(null)
const isLoading = ref(true)
const errorMessage = ref('')

onMounted(async () => {
  try {
    const response = await UserServices.getUserProfile()
    user.value = response.user
  } catch (err) {
    console.error('Profile error:', err)
    errorMessage.value = 'Failed to load profile.'
  } finally {
    isLoading.value = false
  }
})

function formatDate(dateStr) {
  if (!dateStr) return 'N/A'
  return new Date(dateStr).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  })
}

const subRoleLabel = computed(() => {
  if (!user.value?.subRole) return ''
  return user.value.role === 'student' ? 'Degree' : 'Sub Role'
})

</script>

<style scoped>
.profile-wrapper {
  max-width: 600px;
  margin: 2rem auto;
  padding: 1.5rem;
  background-color: #fafafa;
  border: 1px solid #ddd;
  border-radius: 6px;
  font-family: system-ui, sans-serif;
}

.profile-title {
  font-size: 1.6rem;
  margin-bottom: 1rem;
  border-bottom: 2px solid #0077c8;
  padding-bottom: 0.5rem;
  color: #223440;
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
</style>
