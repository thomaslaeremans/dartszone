import { Toaster } from "@/components/ui/toaster";
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import ProtectedRoute from './components/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';
import Dashboard from './pages/Dashboard/Dashboard';
import QuickGame from './pages/QuickGame/QuickGame';
import Statistics from './pages/Statistics';
import Profile from './pages/Profile/Profile';
import Settings from "./pages/Settings";
import EditProfile from "./pages/Profile/EditProfile";
import UserProfile from "./pages/Profile/UserProfile";
import Classic from "./pages/QuickGame/Classic";
import Dartboard from "./pages/QuickGame/Dartboard";
import EndGame from "./pages/QuickGame/EndGame";
import MatchDetail from "./pages/MatchDetail";
import TournamentOverview from "./pages/Tournaments/Overview";
import CreateTournament from "./pages/Tournaments/Create";
import TournamentDetail from "./pages/Tournaments/Detail";
import Friends from "./pages/Friends/Friends";
import ChallengeDartboard from "@/pages/Challenges/ChallengeDartboard";
import ChallengeEndGame from "@/pages/Challenges/ChallengeEndGame";
import OnlinePage from "@/pages/Online/OnlinePage";
import CreateLobby from "@/pages/Online/CreateLobby";
import LobbyDartboard from "@/pages/Online/LobbyDartboard";
import LobbyEndGame from "@/pages/Online/LobbyEndGame";
import EmailVerified from "@/pages/EmailVerified";
import MatchReplay from "@/pages/Tournaments/Matchreplay";

// Tablet Scoring
import TabletConnect from "./pages/Tablet/TabletConnect";
import TabletBlock from "./pages/Tablet/TabletBlock";
import TabletScoring from "./pages/Tablet/TabletScoring";
import TabletDartboard from "./pages/Tablet/TabletDartboard";
import TabletEndGame from "./pages/Tablet/TabletEndGame";
import TabletProtectedRoute from "./components/Tablet/TabletProtectedRoute";


function AppRoutes() {
  const location = useLocation();

  return (
    <Routes>
      {/* Public routes */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/email-verified" element={<EmailVerified />} />

      {/* ── Tablet Scoring routes (eigen layout, geen DashboardLayout) ── */}
      <Route path="/tablet" element={<TabletConnect />} />
      <Route path="/tablet/block" element={
        <TabletProtectedRoute>
          <TabletBlock />
        </TabletProtectedRoute>
      } />
      <Route path="/tablet/match/:id" element={
        <TabletProtectedRoute>
          <TabletScoring />
        </TabletProtectedRoute>
      } />
      <Route path="/tablet/dartboard/:id" element={
        <TabletProtectedRoute>
          <TabletDartboard />
        </TabletProtectedRoute>
      } />
      <Route path="/tablet/endgame" element={
        <TabletProtectedRoute>
          <TabletEndGame />
        </TabletProtectedRoute>
      } />

      {/* Protected routes with DashboardLayout */}
      <Route
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />

        {/*Quick Game routes*/}
        <Route path="/quick-game" element={<QuickGame />} />
        <Route path="/quick-game/x01" element={<Classic />}/>
        <Route path="/dartboard" element={<Dartboard/>}/>
        <Route path="/endgame" element={<EndGame />}/>

        <Route path="/statistics" element={<Statistics />} />
        <Route path="/match/:id" element={<MatchDetail />} />

        {/* Tournaments routes */}
        <Route path="/tournaments" element={<TournamentOverview/>}/>
        <Route path="/tournaments/create" element={<CreateTournament/>}/>
        <Route path="/tournaments/:id" element={<TournamentDetail/>}/>
        <Route path="/tournaments/:tournamentId/matches/:matchId" element={<MatchReplay/>}/>

        <Route path="/profile" element={<Profile />} />
        <Route path="/profile/edit-profile" element={<EditProfile />}/>
        <Route path="/users/:id" element={<UserProfile />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/friends" element={<Friends />} />
        <Route path="/challenge/:id" element={<ChallengeDartboard />} />
        <Route path="/challenge-endgame" element={<ChallengeEndGame />} />

        {/* Online/Lobby routes */}
        <Route path="/online" element={<OnlinePage />} />
        <Route path="/online/create" element={<CreateLobby />} />
        <Route path="/online/:id" element={<LobbyDartboard />} />
        <Route path="/online-endgame" element={<LobbyEndGame />} />

      </Route>

      {/* Redirect root */}
      <Route
        path="/"
        element={
          localStorage.getItem('token')
            ? <Navigate to="/dashboard" replace />
            : <Navigate to="/login" replace />
        }
      />

      {/* 404 */}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <Router>
      <AppRoutes />
      <Toaster />
    </Router>
  );
}