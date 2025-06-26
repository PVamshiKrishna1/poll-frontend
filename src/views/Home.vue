<template>
  <div class="home-container">
    <!-- Welcome Message -->
    <div class="welcome-container">
      <h1 class="welcome-message">Welcome, {{ firstName }}!</h1>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';

const firstName = ref('Guest');

onMounted(() => {
  // Get user first name from localStorage
  const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
  if (storedUser?.firstName) {
    firstName.value = storedUser.firstName;
  } else if (storedUser?.email) {
    // If no firstName, use email prefix as fallback
    firstName.value = storedUser.email.split('@')[0];
  }
});
</script>

<style scoped>
.home-container {
  width: 95%;
  margin: 1rem auto;
  padding: 2rem 1.5rem;
  font-family: "Segoe UI", Arial, sans-serif;
  background-color: #fff;
  box-shadow: 0 0 8px rgba(0, 0, 0, 0.05);
  border-radius: 8px;
  min-height: 80vh;
}

.welcome-container {
  text-align: center;
  padding: 4rem 0;
}

.welcome-message {
  font-size: 3rem;
  font-weight: 600;
  color: #223440;
  margin: 0;
  background: linear-gradient(135deg, #0077c8, #005fa3);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}
</style>