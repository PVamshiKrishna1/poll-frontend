<template>
  <v-container class="fill-height d-flex align-center justify-center">
    <v-card class="pa-8 rounded-xl elevation-10 login-card" max-width="550" outlined>
      <v-card-title class="text-h4 justify-center mb-3 text-center">
        Login
      </v-card-title>

      <v-card-text>
        <v-text-field v-model="user.email" label="Email Address" prepend-icon="mdi-email-outline" type="email" required
          dense hide-details="auto" autocomplete="email" class="custom-input" />

        <v-text-field v-model="user.password" :type="showPassword ? 'text' : 'password'" label="Password"
          prepend-icon="mdi-lock-outline" required dense hide-details="auto" autocomplete="current-password"
          class="custom-input">
          <template #append>
            <v-icon class="cursor-pointer" @click="togglePasswordVisibility">
              {{ showPassword ? "mdi-eye" : "mdi-eye-off" }}
            </v-icon>
          </template>
        </v-text-field>

        <v-btn class="mt-9 book-btn" large block elevation="2" @click="login">
          Log In
        </v-btn>

        <div class="mt-4 text-center create-prompt">
          <span class="signup-text">New here? </span>
          <v-btn variant="text" color="primary" class="create-link" @click="openCreateAccount">
            Register here
          </v-btn>
        </div>
      </v-card-text>
    </v-card>

    <v-dialog persistent v-model="isCreateAccount" max-width="600">
      <v-card class="pa-6 rounded-lg">
        <v-card-title class="text-h6 font-weight-bold">
          Create Your Reading Account
        </v-card-title>
        <v-card-text>
          <v-text-field v-model="user.firstName" label="First Name" prepend-icon="mdi-book-open" required dense
            hide-details="auto" autocomplete="given-name" />
          <v-text-field v-model="user.lastName" label="Last Name" prepend-icon="mdi-book" required dense
            hide-details="auto" autocomplete="family-name" />
          <v-text-field v-model="user.email" label="Email" prepend-icon="mdi-email-outline" required dense
            hide-details="auto" :rules="[v => /.+@.+\..+/.test(v) || 'Enter a valid email']" autocomplete="email" />
          <v-text-field v-model="user.password" :type="showPassword ? 'text' : 'password'" label="Password"
            prepend-icon="mdi-lock-outline" required dense hide-details="auto" :rules="[v => v.length >= 6 || 'Password must be at least 6 characters',
            v => /[A-Z]/.test(v) || 'Must include an uppercase letter',
            v => /[a-z]/.test(v) || 'Must include a lowercase letter',
            v => /\d/.test(v) || 'Must include a number',
            v => /[\W_]/.test(v) || 'Must include a special character'
            ]" autocomplete="new-password">
            <template #append>
              <v-icon class="cursor-pointer" @click="togglePasswordVisibility">
                {{ showPassword ? "mdi-eye" : "mdi-eye-off" }}
              </v-icon>
            </template>
          </v-text-field>
        </v-card-text>

        <v-card-actions class="d-flex justify-end">
          <v-btn text color="red" @click="closeCreateAccount">Cancel</v-btn>
          <v-btn color="primary" @click="createAccount">Register</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-snackbar v-model="snackbar.value" :color="snackbar.color" timeout="3000" rounded elevation="6">
      {{ snackbar.text }}
      <template #actions>
        <v-btn text @click="closeSnackBar">Close</v-btn>
      </template>
    </v-snackbar>
  </v-container>
</template>

<script setup>
import { ref } from "vue";
import { useRouter } from "vue-router";
import UserServices from "../services/UserServices.js";

const router = useRouter();
const isCreateAccount = ref(false);
const showPassword = ref(false);
const snackbar = ref({
  value: false,
  color: "",
  text: "",
});

const user = ref({
  firstName: "",
  lastName: "",
  email: "",
  password: "",
});

function togglePasswordVisibility() {
  showPassword.value = !showPassword.value;
}

async function login() {
  if (!user.value.email || !user.value.password) {
    snackbar.value = {
      value: true,
      color: "error",
      text: "Email and password are required!",
    };
    return;
  }

  try {
    const { user: loggedInUser, token } = await UserServices.loginUser(user.value);

    console.log("Logged in user:", loggedInUser); // Debug log to check user data
    console.log("Token:", token); // Debug log to check token

    if (!loggedInUser) {
      throw new Error("Login failed: user data missing.");
    }

    // Save user and token separately
    localStorage.setItem("user", JSON.stringify(loggedInUser));
    localStorage.setItem("authToken", token);

    // Set axios default header
    import("axios").then(({ default: axios }) => {
      axios.defaults.headers.common["Authorization"] = `Bearer ${token}`;
    });

    snackbar.value = {
      value: true,
      color: "green",
      text: "Login successful!",
    };

    // Use optional chaining to safely check firstLogin flag
    if (loggedInUser?.firstLogin) {
      router.push({ name: "selectGenres" });
    } else {
      router.push({ name: "home" });
    }

  } catch (error) {
    console.error(error);
    snackbar.value = {
      value: true,
      color: "error",
      text: error.response?.data?.message || error.message || "Login failed!",
    };
  }
}


async function createAccount() {
  if (!user.value.firstName || !user.value.lastName || !user.value.email || !user.value.password) {
    snackbar.value = {
      value: true,
      color: "error",
      text: "All fields are required!",
    };
    return;
  }

  try {
    await UserServices.addUser(user.value);

    snackbar.value = {
      value: true,
      color: "green",
      text: "Account created successfully!",
    };

    // Populate login fields automatically
    user.value.email = user.value.email;
    user.value.password = user.value.password;

    // Close the Create Account modal
    isCreateAccount.value = false;

  } catch (error) {
    console.error(error);
    snackbar.value = {
      value: true,
      color: "error",
      text: error.response?.data?.message || "Error creating account!",
    };
  }
}

function resetForm() {
  user.value = {
    firstName: "",
    lastName: "",
    email: "",
    password: "",
  };
}

function openCreateAccount() {
  isCreateAccount.value = true;
}

function closeCreateAccount() {
  isCreateAccount.value = false;
}

function closeSnackBar() {
  snackbar.value.value = false;
}
</script>

<style scoped>
.fill-height {
  height: 250vh;
  width: 1300vw;
  background: url('../components/assests/book.jpg') no-repeat center center;
  background-size: 100%;
  font-family: "Inter", "Helvetica Neue", Arial, sans-serif;
}

/* Login Card: Clean and modern */
.login-card {
  background: rgba(255, 255, 255, 0.95);
  box-shadow: 0 4px 12px rgba(0, 110, 255, 0.2);
  /* Softer, more natural shadow */
  border-radius: 5x;
  /* Adjusted for a sleeker look */
  padding: 10px;
  /* Reduced padding for better spacing */
  width: 1400px;
  /* Ensures consistent sizing */
  max-width: 80%;
  /* Responsive design for smaller screens */
}

/* Updated Typography */
.login-card .text-h4 {
  font-family: "Poppins", sans-serif;
  color: #333333;
  font-size: 2rem;
  font-weight: 1600;
  text-align: center;
}


.book-btn {
  background-color: #3b5998;
  /* Deep blue */
  color: white;
  font-size: 1.2rem;
  font-weight: bold;
  border-radius: 20px;
  padding: 12px;
  transition: all 0.3s ease;
}

.book-btn:hover {
  background-color: #5271b3;
  transform: scale(1.05);
}

.create-prompt {
  display: flex;
  justify-content: center;
  align-items: center;
  font-size: 1rem;
  color: #2c2c2c;
}

.signup-text {
  margin-right: 6px;
}

.create-link {
  font-weight: bold;
  font-size: 1rem;
  color: #3b5998;
  text-decoration: underline;
}

.create-link:hover {
  color: #5271b3;
}



/* Transitions for a smooth feel */
.create-link,
.book-btn {
  transition: all 0.3s ease;
}
</style>
