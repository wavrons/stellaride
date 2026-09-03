import { BrowserRouter, Routes, Route } from 'react-router-dom';
import DeviceGateTest from './dev/DeviceGateTest';
import PasskeyEnrollPrompt from './prompts/PasskeyEnrollPrompt';
import { RouteTransitionProvider } from './components/waypoint';
import Cluster from './pages/Cluster';
import Day from './pages/Day';
import Settings from './pages/Settings';
import Landing from './pages/Landing';
import Trip from './pages/Trip';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Trips from './pages/Trips';
import TripDetail from './pages/TripDetail';
import TripOverview from './pages/TripOverview';
import Itinerary from './pages/Itinerary';
import Daily from './pages/Daily';
import Todo from './pages/Todo';
import Profile from './pages/Profile';
import NewTrip from './pages/NewTrip';
import TripSettings from './pages/TripSettings';
import EditTrip from './pages/EditTrip';
import VisitorPinEntry from './pages/VisitorPinEntry';
import VisitorTripView from './pages/VisitorTripView';
import AdminDashboard from './pages/AdminDashboard';
import InvitationManagement from './pages/InvitationManagement';
import UserManagement from './pages/UserManagement';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { AdminRoute } from './components/auth/AdminRoute';

function App() {
  // No basename: the app is served at the domain root on Vercel.
  // Must stay in step with `base` in vite.config.ts.
  return (
    <BrowserRouter>
      <RouteTransitionProvider>
        {/* Renders only for an authenticated user who has no passkey yet, at most once
            per user per device. Outside <Routes> so it can appear on any screen. */}
        <PasskeyEnrollPrompt />
        <Routes>
          {/* Public routes */}
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/visitor/:tripId" element={<VisitorPinEntry />} />
          <Route path="/visitor/:tripId/view" element={<VisitorTripView />} />

          {/* v5.5 routes. `/day` with no dayNo resolves the active day from the store. */}
          <Route path="/day" element={<ProtectedRoute><Day /></ProtectedRoute>} />
          <Route path="/day/:dayNo" element={<ProtectedRoute><Day /></ProtectedRoute>} />
          <Route
            path="/cluster/:dayNo/:clusterNo"
            element={<ProtectedRoute><Cluster /></ProtectedRoute>}
          />
          <Route path="/trip" element={<ProtectedRoute><Trip /></ProtectedRoute>} />
          <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
          {/* /info is now unreferenced, but an installed PWA may hold a cached shell or a
              bookmark pointing at it. Cheap to keep; drop it after the trip. */}
          <Route path="/info" element={<ProtectedRoute><Settings /></ProtectedRoute>} />

          {/* Legacy protected routes. Leaving the primary nav in a later phase; not
              rewritten, per Build Spec 6.1. */}
          <Route path="/trips" element={<ProtectedRoute><Trips /></ProtectedRoute>} />
          <Route path="/trips/new" element={<ProtectedRoute><NewTrip /></ProtectedRoute>} />
          <Route path="/trips/:tripId" element={<ProtectedRoute><TripDetail /></ProtectedRoute>} />
          <Route path="/trips/:tripId/overview" element={<ProtectedRoute><TripOverview /></ProtectedRoute>} />
          <Route path="/trips/:tripId/itinerary" element={<ProtectedRoute><Itinerary /></ProtectedRoute>} />
          <Route path="/trips/:tripId/settings" element={<ProtectedRoute><TripSettings /></ProtectedRoute>} />
          <Route path="/trips/:tripId/edit" element={<ProtectedRoute><EditTrip /></ProtectedRoute>} />
          <Route path="/daily" element={<ProtectedRoute><Daily /></ProtectedRoute>} />
          <Route path="/daily/:tripId" element={<ProtectedRoute><Daily /></ProtectedRoute>} />
          <Route path="/todo" element={<ProtectedRoute><Todo /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />

          {/* Admin routes */}
          <Route path="/admin/dashboard" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
          <Route path="/admin/invitations" element={<AdminRoute><InvitationManagement /></AdminRoute>} />
          <Route path="/admin/users" element={<AdminRoute><UserManagement /></AdminRoute>} />

          {/* Diagnostic only, unlinked. WebAuthn binds to the hostname and needs a
              secure context, so this must be reachable on the real deployed origin.
              Remove once A7 verification is signed off. */}
          <Route path="/dev/gate" element={<DeviceGateTest />} />
        </Routes>
      </RouteTransitionProvider>
    </BrowserRouter>
  );
}

export default App;
