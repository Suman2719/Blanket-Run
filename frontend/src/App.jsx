
import './App.css';


import { Routes, Route, Navigate } from 'react-router-dom';

import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import PendingApproval from './pages/PendingApproval';
import ForgotPassword from './pages/ForgotPassword';

import DonorDashboard from './pages/donor/DonorDashboard';
import ShelterDashboard from './pages/shelter/ShelterDashboard';
import VolunteerDashboard from './pages/volunteer/VolunteerDashboard';
import AdminDashboard from './pages/admin/AdminDashboard';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />

      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/pending-approval" element={<PendingApproval />} />

      <Route path="/donor/dashboard" element={<DonorDashboard />} />
      <Route path="/shelter/dashboard" element={<ShelterDashboard />} />
      <Route path="/volunteer/dashboard" element={<VolunteerDashboard />} />
      <Route path="/admin/dashboard" element={<AdminDashboard />} />

      <Route path="*" element={<Navigate to="/" replace />} />
      <Route path="/forgot-password" element={<ForgotPassword/>} />
    </Routes>
  );
}

export default App;
