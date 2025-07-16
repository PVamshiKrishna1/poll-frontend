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

    <v-dialog persistent v-model="isCreateAccount" max-width="700">
    <v-card class="pa-6 rounded-lg">
      <v-card-title class="text-h6 font-weight-bold">
        Create Your Account
      </v-card-title>

      <v-card-text>
        <v-text-field
  v-model="user.firstName"
  label="First Name"
  prepend-icon="mdi-book-open"
  :rules="[
    v => !!v || 'First name is required',
    v => v.length >= 2 || 'At least 2 characters'
  ]"
  required dense hide-details="auto"
  autocomplete="given-name"
/>

<v-text-field
  v-model="user.lastName"
  label="Last Name"
  prepend-icon="mdi-book"
  :rules="[
    v => !!v || 'Last name is required',
    v => v.length >= 2 || 'At least 2 characters'
  ]"
  required dense hide-details="auto"
  autocomplete="family-name"
/>


        <v-select
          v-model="user.role"
          :items="['Student', 'Instructor', 'Admin']"
          label="Select your Role"
          prepend-icon="mdi-account-circle"
          dense required hide-details="auto"
        />

        <v-select
          v-if="user.role?.toLowerCase() === 'student'"
          v-model="user.subRole"
          :items="['Undergraduate', 'Graduate']"
          label="Student Type"
          prepend-icon="mdi-school"
          dense required hide-details="auto"
        />

        <v-text-field
          v-if="user.role?.toLowerCase() === 'instructor' || user.role?.toLowerCase() === 'admin'"
          v-model="user.instructorCode"
          :label="user.role?.toLowerCase() === 'admin' ? 'Admin Access Code' : 'Instructor Access Code'"
          prepend-icon="mdi-key"
          dense required hide-details="auto"
          :rules="[
                    v => !!v || `${user.role} code is required`,
                    v => v.length >= 6 || 'Code must be at least 6 characters',
                    v => {
                      const code = v?.toUpperCase() || '';
                      if (user.role === 'Admin' && code.includes('OC-FACULTY')) {
                        return 'Use only Admin code, not Faculty code';
                      }
                      if (user.role === 'Instructor' && code.includes('OC-ADMIN')) {
                        return 'Use only Faculty code, not Admin code';
                      }
                      return true;
                    }
                  ]"
  

        />

        <v-text-field
          v-model="user.email"
          label="Email"
          prepend-icon="mdi-email-outline"
          required dense hide-details="auto"
          :rules="[v => /.+@.+\..+/.test(v) || 'Enter a valid email']"
          autocomplete="email"
        />

        <v-text-field
  v-model="user.password"
  :type="showPassword ? 'text' : 'password'"
  label="Password"
  prepend-icon="mdi-lock-outline"
  dense required hide-details="auto"
  autocomplete="new-password"
  :rules="[
    v => !!v || 'Password is required',
    v => v.length >= 6 || 'At least 6 characters',
    v => /[A-Z]/.test(v) || 'Must include an uppercase letter',
    v => /[a-z]/.test(v) || 'Must include a lowercase letter',
    v => /\d/.test(v) || 'Must include a number',
    v => /[\W_]/.test(v) || 'Must include a special character'
  ]"
>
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

// Include all possible fields
const user = ref({
  firstName: "",
  lastName: "",
  email: "",
  password: "",
  role: "",
  subRole: "",
  instructorCode: ""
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

    localStorage.setItem("user", JSON.stringify(loggedInUser));
    localStorage.setItem("authToken", token);

    import("axios").then(({ default: axios }) => {
      axios.defaults.headers.common["Authorization"] = `Bearer ${token}`;
    });

    snackbar.value = {
      value: true,
      color: "green",
      text: "Login successful!",
    };

    if (loggedInUser.isAdmin) {
      router.push({ name: "adminDashboard" });
    }
    else if (loggedInUser.role && loggedInUser.role.toLowerCase() === "instructor")
 {
      router.push({ name: "instructorDashboard" });
    }
    else {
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
  // Validate required fields
  if (!user.value.firstName || !user.value.lastName || !user.value.email || !user.value.password || !user.value.role) {
    snackbar.value = {
      value: true,
      color: "error",
      text: "All fields are required, including role!",
    };
    return;
  }

  if (user.value.role === "Student" && !user.value.subRole) {
    snackbar.value = {
      value: true,
      color: "error",
      text: "Student type is required for Students.",
    };
    return;
  }

  const code = user.value.instructorCode?.toUpperCase();

  // Validation for Admin/Instructor codes
  if ((user.value.role === "Instructor" || user.value.role === "Admin") && !code) {
    snackbar.value = {
      value: true,
      color: "error",
      text: `Access code is required for ${user.value.role}s.`,
    };
    return;
  }

  const roleCodeMapping = {
    Admin: "OC-ADMIN",
    Instructor: "OC-FACULTY",
  };

  // Role-specific code validation
  if (user.value.role === "Admin" && code.includes(roleCodeMapping.Instructor)) {
    snackbar.value = {
      value: true,
      color: "error",
      text: "Use only Admin access code, not Faculty code.",
    };
    return;
  }

  if (user.value.role === "Instructor" && code.includes(roleCodeMapping.Admin)) {
    snackbar.value = {
      value: true,
      color: "error",
      text: "Use only Instructor access code, not Admin code.",
    };
    return;
  }

  // Proceed with sending the data to backend if validation passed
  try {
    await UserServices.addUser(user.value);

    snackbar.value = {
      value: true,
      color: "green",
      text: "Account created successfully!",
    };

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
    role: "",
    subRole: "",
    instructorCode: ""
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
  height: 100vh;
  width: 100vw;
  background-color: #f5f7fa; /* Soft neutral background */
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: "Inter", "Helvetica Neue", Arial, sans-serif;
}

.login-card {
  background: #ffffff;
  box-shadow: 0 4px 12px rgba(0, 110, 255, 0.1);
  border-radius: 12px;
  padding: 40px;
  width: 100%;
  max-width: 500px;
}

.login-card .text-h4 {
  font-family: "Poppins", sans-serif;
  color: #333333;
  font-size: 2rem;
  font-weight: 600;
  text-align: center;
}

.book-btn {
  background-color: #3b5998;
  color: white;
  font-size: 1.1rem;
  font-weight: bold;
  border-radius: 8px;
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
  margin-top: 12px;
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

.create-link,
.book-btn {
  transition: all 0.3s ease;
}
</style>

