import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import PublicLayout from './layouts/PublicLayout';
import DashboardLayout from './layouts/DashboardLayout';

import ComplainantLandingPage from './pages/ComplainantLandingPage';
import ConsentPrivacyPage from './pages/ConsentPrivacyPage';
import LoginPage from './pages/LoginPage';
import SupportResourcesPage from './pages/SupportResourcesPage';
import NewScreeningPage from './pages/NewScreeningPage';
import TextAssessmentPage from './pages/TextAssessmentPage';
import VoiceAssessmentPage from './pages/VoiceAssessmentPage';
import AssessmentProcessingPage from './pages/AssessmentProcessingPage';
import AssessmentResultsPage from './pages/AssessmentResultsPage';
import OfficerDashboardPage from './pages/OfficerDashboardPage';
import CounsellorDashboardPage from './pages/CounsellorDashboardPage';
import CaseManagementPage from './pages/CaseManagementPage';
import CaseDetailPage from './pages/CaseDetailPage';
import AssessmentHistoryPage from './pages/AssessmentHistoryPage';
import AnalyticsReportsPage from './pages/AnalyticsReportsPage';
import UserManagementPage from './pages/UserManagementPage';
import AuditLogsPage from './pages/AuditLogsPage';
import SettingsPage from './pages/SettingsPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public & Complainant Portal */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<ComplainantLandingPage />} />
            <Route path="/consent" element={<ConsentPrivacyPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/resources" element={<SupportResourcesPage />} />
            <Route path="/screening/:sessionId/text" element={<TextAssessmentPage />} />
            <Route path="/screening/:sessionId/voice" element={<VoiceAssessmentPage />} />
            <Route path="/screening/:sessionId/processing" element={<AssessmentProcessingPage />} />
            <Route path="/screening/:sessionId/result" element={<AssessmentResultsPage />} />
          </Route>

          {/* Authorized Staff Dashboards */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute allowedRoles={['admin', 'officer', 'counsellor']}>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/dashboard/officer" replace />} />
            <Route
              path="officer"
              element={
                <ProtectedRoute allowedRoles={['admin', 'officer']}>
                  <OfficerDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="counsellor"
              element={
                <ProtectedRoute allowedRoles={['admin', 'counsellor']}>
                  <CounsellorDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="screening/new"
              element={
                <ProtectedRoute allowedRoles={['admin', 'officer']}>
                  <NewScreeningPage />
                </ProtectedRoute>
              }
            />
            <Route path="cases" element={<CaseManagementPage />} />
            <Route path="cases/:caseId" element={<CaseDetailPage />} />
            <Route path="history" element={<AssessmentHistoryPage />} />
            <Route path="analytics" element={<AnalyticsReportsPage />} />
            <Route
              path="users"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <UserManagementPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="audit-logs"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AuditLogsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="settings"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <SettingsPage />
                </ProtectedRoute>
              }
            />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
