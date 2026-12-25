import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Booking from './pages/Booking';

// Componente para proteger rutas privadas: si no hay token, redirige a /login
function PrivateRoute({ children }) {
  const { token, loading } = useAuth();
  if (loading) return <p style={{ textAlign: 'center', marginTop: '3rem' }}>Cargando...</p>;
  return token ? children : <Navigate to="/login" />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/"
            element={
              <PrivateRoute>
                <Booking />
              </PrivateRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}