<script setup>
import MenuBar from "./components/MenuBar.vue";
</script>

<template>
  <v-app :style="{ background: '#F4F4F4' }">
    <MenuBar :key="$route.fullPath" />
    <v-main>
      <router-view />
    </v-main>
  </v-app>
</template>

<style>
/* Global button styling */
.v-btn {
  transition: all 0.25s ease;
  border-radius: 24px;
  font-weight: 600;
}

.v-btn:hover {
  transform: scale(1.04);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);
  background-color: #154ec1 !important; /* Stronger blue */
  color: white !important;
}

/* Text variant buttons hover */
.v-btn--variant-text:hover {
  background-color: rgba(21, 78, 193, 0.1) !important;
  color: #154ec1 !important;
  text-decoration: underline;
  cursor: pointer;
}

/* Optional: genre chips hover */
.v-chip:hover {
  background-color: #1976d2 !important;
  color: #fff !important;
  cursor: pointer;
  transform: scale(1.03);
  transition: all 0.2s ease;
}
</style>
