import { createRouter, createWebHistory } from "vue-router";
import axios from "axios";

const routes = [
  { path: "/login", name: "login", component: () => import("/src/views/Login.vue") },
  { path: "/home", name: "home", component: () => import("/src/views/Home.vue") },
  { path: "/profile", name: "profile", component: () => import("/src/views/Profile.vue") },
  { path: "/instructor", name: "instructorDashboard", component: () => import("/src/views/InstructorDashboard.vue") },
  { path: "/class-management", name: "classManagement", component: () => import("/src/views/ClassManagement.vue") },
  { path: "/admin/dashboard", name: "adminDashboard", component: () => import("/src/views/AdminDashboard.vue") },
  {
    path: "/:catchAll(.*)",
    redirect: { name: "home" }
  }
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

  if ((!token || !user) && to.name !== "login") {
    return next({ name: "login" });
  }

  if (user?.isAdmin) {
    if (to.name !== "adminDashboard" && to.name !== "profile") {
      return next({ name: "adminDashboard" });
    }
  }

  next();
});

export default router;