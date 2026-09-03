import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Trips from './pages/Trips';
import TripDetail from './pages/TripDetail';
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

function App() {
  return (
    <BrowserRouter basename="/waypoint">
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/trips" element={<Trips />} />
        <Route path="/trips/new" element={<NewTrip />} />
        <Route path="/trips/:tripId" element={<TripDetail />} />
        <Route path="/trips/:tripId/settings" element={<TripSettings />} />
        <Route path="/trips/:tripId/edit" element={<EditTrip />} />
        <Route path="/visitor/:tripId" element={<VisitorPinEntry />} />
        <Route path="/visitor/:tripId/view" element={<VisitorTripView />} />
        <Route path="/daily" element={<Daily />} />
        <Route path="/daily/:tripId" element={<Daily />} />
        <Route path="/todo" element={<Todo />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route path="/admin/invitations" element={<InvitationManagement />} />
        <Route path="/admin/users" element={<UserManagement />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
