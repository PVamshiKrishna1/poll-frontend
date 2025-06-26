<template>
  <v-snackbar v-model="show" :color="color" timeout="3000">
    {{ message }}
  </v-snackbar>
</template>

<script setup>
import { ref } from "vue";

const show = ref(false);
const message = ref("");
const color = ref("blue"); // Default color changed to neutral blue

// Function to trigger snackbar with a custom message and color
function showMessage(msg, msgType = "info") {
  message.value = msg;

  // Set color dynamically based on message type
  switch (msgType) {
    case "success":
      color.value = "green";
      break;
    case "error":
      color.value = "red";
      break;
    case "warning":
      color.value = "orange";
      break;
    default:
      color.value = "light green"; // Neutral color for generic messages
  }

  show.value = true;
}

defineExpose({ showMessage });
</script>