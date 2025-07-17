<template>
  <header class="app-header">
    <div class="logo" @click="goHome">Poll Master</div>

    <nav class="nav-links">
      <button v-if="user !== null" @click="goProfile" aria-label="Profile">
        <span class="pi pi-user" style="font-size: 22px"></span>
      </button>

      <button v-if="user !== null" @click="logout" aria-label="Logout">
        <span class="pi pi-sign-out" style="font-size: 22px"></span>
      </button>
    </nav>
  </header>
</template>


<script setup>import { ref, onMounted, watch } from "vue"
import { useRouter, useRoute } from "vue-router"
import UserServices from "../services/UserServices"

const router = useRouter()
const route  = useRoute()
const user   = ref(null)

onMounted(() => {
  const storedUser = localStorage.getItem("user")
  if (storedUser && storedUser !== "undefined") {
    try {
      user.value = JSON.parse(storedUser)
    } catch {
      user.value = null
    }
  }
})

watch(() => localStorage.getItem("user"), (newVal) => {
  user.value = newVal && newVal !== "undefined" ? JSON.parse(newVal) : null
})

function logout() {
  UserServices.logoutUser()
    .then(() => {
      localStorage.removeItem("user")
      localStorage.removeItem("authToken")
      user.value = null
      router.push({ name: "login" })
    })
    .catch((error) => console.error("Logout error:", error))
}

function goHome() {
  if (user.value) {
    router.push({ name: "home" })
  }
}

function goProfile() {
  if (user.value) {
    router.push({ name: "profile" })
  }
}

</script>

<style scoped>
.app-header {
  background-color: #fff;
  border-bottom: 1px solid #eee;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 32px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.05);
}

.logo {
  font-size: 20px;
  font-weight: bold;
  color: #80162b;
  cursor: pointer;
}

.nav-links {
  display: flex;
  align-items: center;
  gap: 20px;
}

.nav-links a,
.nav-links button {
  font-size: 16px;
  color: #333;
  background: none;
  border: none;
  cursor: pointer;
  text-decoration: none;
  transition: color 0.2s ease;
}

.nav-links a:hover,
.nav-links button:hover {
  color: #80162b;
}
</style>