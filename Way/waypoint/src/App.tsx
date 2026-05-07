import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { AdminRoute } from './components/auth/AdminRoute';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Trips from './pages/Trips';
import TripOverview from './pages/TripOverview';
import TripDetail from './pages/TripDetail';
import Itinerary from './pages/Itinerary';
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

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/visitor/:tripId" element={<VisitorPinEntry />} />
        <Route path="/visitor/:tripId/view" element={<VisitorTripView />} />

        {/* Protected routes (require authentication) */}
        <Route path="/trips" element={<ProtectedRoute><Trips /></ProtectedRoute>} />
        <Route path="/trips/new" element={<ProtectedRoute><NewTrip /></ProtectedRoute>} />
        <Route path="/trips/:tripId" element={<ProtectedRoute><TripOverview /></ProtectedRoute>} />
        <Route path="/trips/:tripId/overview" element={<ProtectedRoute><TripDetail /></ProtectedRoute>} />
        <Route path="/trips/:tripId/itinerary" element={<ProtectedRoute><Itinerary /></ProtectedRoute>} />
        <Route path="/trips/:tripId/settings" element={<ProtectedRoute><TripSettings /></ProtectedRoute>} />
        <Route path="/trips/:tripId/edit" element={<ProtectedRoute><EditTrip /></ProtectedRoute>} />
        <Route path="/todo" element={<ProtectedRoute><Todo /></ProtectedRoute>} />
        <Route path="/todo/:tripId" element={<ProtectedRoute><Todo /></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />

        {/* Admin-only routes */}
        <Route path="/admin/dashboard" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
        <Route path="/admin/invitations" element={<AdminRoute><InvitationManagement /></AdminRoute>} />
        <Route path="/admin/users" element={<AdminRoute><UserManagement /></AdminRoute>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
