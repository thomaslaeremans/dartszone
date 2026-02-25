import { StrictMode } from "react";
import ReactDOM from "react-dom/client";
import { RouterProvider } from "react-router-dom";
import App from "./App"; 
import { AuthProvider } from "@/context/AuthContext";
import { ChallengeProvider } from "@/context/ChallengeContext";
import { ThemeProvider } from "@/components/theme-provider";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider defaultTheme="light" storageKey="dartszone-theme">
      <AuthProvider>
        <ChallengeProvider>
          <App />
        </ChallengeProvider>
      </AuthProvider>
    </ThemeProvider>
  </StrictMode>
);