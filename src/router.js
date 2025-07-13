import { createRouter, createWebHistory } from "vue-router";
import axios from "axios";

const routes = [
  { path: "/login", name: "login", component: () => import("/src/views/Login.vue") },
  { path: "/home", name: "home", component: () => import("/src/views/Home.vue") },
  { path: "/profile", name: "profile", component: () => import("/src/views/Profile.vue") },
  { path: "/instructor", name: "instructorDashboard", component: () => import("/src/views/InstructorDashboard.vue") },

  { path: "/admin/dashboard", name: "adminDashboard", component: () => import("/src/views/AdminDashboard.vue") },
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});

router.beforeEach(async (to, from, next) => {
  const token = localStorage.getItem("authToken");
  let user = null;

  try {
    const userData = localStorage.getItem("user");
    if (userData && userData !== "undefined") {
      user = JSON.parse(userData);
    }
  } catch {
    localStorage.removeItem("user");
  }

  // Redirect admin users immediately to dashboard
  if (user?.isAdmin) {
    if (to.name !== "adminDashboard") {
      return next({ name: "adminDashboard" });
    }
    return next();
  }

  // Redirect non-authenticated users to login
  if (!token && to.name !== "login") {
    return next({ name: "login" });
  }

  next();
});

export default router;