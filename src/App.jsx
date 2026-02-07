import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { SettingsProvider } from './context/SettingsContext';

// Admin Components
import AdminLayout from './admin/AdminLayout';
import Login from './admin/Login';
import Dashboard from './admin/Dashboard';
import Recommendations from './admin/Recommendations';
import Analytics from './admin/Analytics';
import Settings from './admin/Settings';
import Bookings from './admin/Bookings';
import AIAgent from './admin/AIAgent';

// User Components
import UserLayout from './user/UserLayout';
import RoomList from './user/RoomList';
import BookingForm from './user/BookingForm';
import Confirmation from './user/Confirmation';
import Amenities from './user/Amenities';
import Contact from './user/Contact';
import CustomerAuth from './user/CustomerAuth';

function App() {
    return (
        <SettingsProvider>
            <Router>
                <Routes>
                    {/* Admin Routes */}
                    <Route path="/login" element={<Login />} />
                    <Route path="/admin" element={<AdminLayout />}>
                        <Route index element={<Dashboard />} />
                        <Route path="recommendations" element={<Recommendations />} />
                        <Route path="analytics" element={<Analytics />} />
                        <Route path="bookings" element={<Bookings />} />
                        <Route path="settings" element={<Settings />} />
                        <Route path="ai-agent" element={<AIAgent />} />
                    </Route>

                    {/* Customer Auth */}
                    <Route path="/auth" element={<CustomerAuth />} />

                    {/* User Routes */}
                    <Route path="/" element={<UserLayout />}>
                        <Route index element={<RoomList />} />
                        <Route path="book" element={<BookingForm />} />
                        <Route path="confirmation" element={<Confirmation />} />
                        <Route path="amenities" element={<Amenities />} />
                        <Route path="contact" element={<Contact />} />
                    </Route>

                    {/* Fallback */}
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            </Router>
        </SettingsProvider>
    );
}

export default App;
