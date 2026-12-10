import { Route, Routes } from "react-router-dom";
import AppShell from "@/components/layout/AppShell";
import ProtectedRoute from "./ProtectedRoute";

import LandingPage from "@/pages/Landing/LandingPage";
import LoginPage from "@/pages/Auth/LoginPage";
import RegisterPage from "@/pages/Auth/RegisterPage";
import ForgotPasswordPage from "@/pages/Auth/ForgotPasswordPage";

import DashboardPage from "@/pages/Dashboard/DashboardPage";
import MeetingsPage from "@/pages/Meetings/MeetingsPage";
import MeetingDetailsPage from "@/pages/Meetings/MeetingDetailsPage";
import AudioRecordingPage from "@/pages/Recording/AudioRecordingPage";
import AudioUploadPage from "@/pages/Recording/AudioUploadPage";
import AudioEnhancementPage from "@/pages/Recording/AudioEnhancementPage";
import LiveTranscriptionPage from "@/pages/Transcription/LiveTranscriptionPage";
import SpeakerIdentificationPage from "@/pages/Transcription/SpeakerIdentificationPage";
import AiSummaryPage from "@/pages/Summary/AiSummaryPage";
import ActionItemsPage from "@/pages/Summary/ActionItemsPage";
import TranslationPage from "@/pages/Summary/TranslationPage";
import ChatbotPage from "@/pages/Chatbot/ChatbotPage";
import AnalyticsPage from "@/pages/Analytics/AnalyticsPage";
import ReportsPage from "@/pages/Reports/ReportsPage";
import KnowledgeBasePage from "@/pages/KnowledgeBase/KnowledgeBasePage";
import CalendarPage from "@/pages/Calendar/CalendarPage";
import ProfilePage from "@/pages/Settings/ProfilePage";
import SettingsSecurityPage from "@/pages/Settings/SettingsSecurityPage";

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />

      <Route
        element={
          <ProtectedRoute>
            <AppShell />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/meetings" element={<MeetingsPage />} />
        <Route path="/meetings/:id" element={<MeetingDetailsPage />} />
        <Route path="/record" element={<AudioRecordingPage />} />
        <Route path="/upload" element={<AudioUploadPage />} />
        <Route path="/audio-enhancement" element={<AudioEnhancementPage />} />
        <Route path="/live-transcription" element={<LiveTranscriptionPage />} />
        <Route path="/speakers" element={<SpeakerIdentificationPage />} />
        <Route path="/summary" element={<AiSummaryPage />} />
        <Route path="/action-items" element={<ActionItemsPage />} />
        <Route path="/translation" element={<TranslationPage />} />
        <Route path="/chatbot" element={<ChatbotPage />} />
        <Route path="/analytics" element={<AnalyticsPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/knowledge-base" element={<KnowledgeBasePage />} />
        <Route path="/calendar" element={<CalendarPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/settings" element={<SettingsSecurityPage />} />
      </Route>

      <Route path="*" element={<LandingPage />} />
    </Routes>
  );
}
