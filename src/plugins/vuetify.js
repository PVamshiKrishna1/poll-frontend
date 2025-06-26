// Styles
import "@mdi/font/css/materialdesignicons.css";
import "vuetify/styles";
import 'primeicons/primeicons.css'

// Vuetify
import { createVuetify } from "vuetify";



const OCTheme = {
  dark: false,
  colors: {
    primary: "#2C3E50",   // Navy
    secondary: "#F4F6F9", // Light gray
    accent: "#2980B9",    // Bright blue
    success: "#27AE60",
    error: "#E74C3C",
    info: "#3498DB",
    warning: "#F39C12",
  },
};



export default createVuetify({
  theme: {
    defaultTheme: "OCTheme",
    themes: {
      OCTheme,
    },
  },
});