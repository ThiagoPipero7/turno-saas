import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import Booking from './pages/Booking';
import Admin from './pages/Admin';

// Componente para proteger rutas privadas: si no hay token, redirige a /login
function PrivateRoute({ children }) {
  const { token, loading } = useAuth();
  if (loading) return <p style={{ textAlign: 'center', marginTop: '3rem' }}>Cargando...</p>;
  return token ? children : <Navigate to="/login" />;
}

// Componente para proteger rutas exclusivas de administradores
function AdminRoute({ children }) {
  const { token, user, loading } = useAuth();

  // Espera a que termine de cargar el usuario desde /auth/me
  if (loading) return <p style={{ textAlign: 'center', marginTop: '3rem' }}>Cargando...</p>;

  // Si no hay sesión, manda al login
  if (!token) return <Navigate to="/login" />;

  // Si hay sesión pero no es admin, lo redirige a la pantalla de reservas
  if (user?.role !== 'admin') return <Navigate to="/" />;

  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Rutas públicas */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Ruta privada principal: reservas */}
          <Route
            path="/"
            element={
              <PrivateRoute>
                <Booking />
              </PrivateRoute>
            }
          />

          {/* Ruta privada solo para admins */}
          <Route
            path="/admin"
            element={
              <AdminRoute>
                <Admin />
              </AdminRoute>
            }
          />

          {/* Cualquier otra URL desconocida redirige a la raíz */}
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}