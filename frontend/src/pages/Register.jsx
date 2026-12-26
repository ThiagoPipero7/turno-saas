import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  // Estados para guardar los datos del formulario
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  // Estados para mostrar errores y deshabilitar el botón mientras envía
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Hook de autenticación para guardar la sesión y hook para redirigir
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault(); // Evita que el navegador recargue la página al enviar el form
    setError('');
    setSubmitting(true);

    try {
      // 1. Crea el usuario en el backend
      await api.post('/auth/register', {
        full_name: fullName,
        email,
        phone: phone || null, // Si no cargó teléfono, manda null
        password,
      });

      // 2. Inicia sesión automáticamente después de registrarse.
      // FastAPI espera los datos de login en formato x-www-form-urlencoded (estándar OAuth2)
      const formData = new URLSearchParams();
      formData.append('username', email);
      formData.append('password', password);

      const loginRes = await api.post('/auth/login', formData, {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      });

      // 3. Guarda el token JWT en el contexto/localStorage y lleva al inicio
      await login(loginRes.data.access_token);
      navigate('/');
    } catch (err) {
      // Manejo de errores: FastAPI devuelve un array de objetos en errores 422
      // y un string en otros errores, así que lo convertimos siempre a texto plano
      // para evitar que React rompa al intentar renderizar un objeto
      const detail = err.response?.data?.detail;
      const message = Array.isArray(detail)
        ? detail.map((e) => e.msg).join(', ')
        : typeof detail === 'string'
        ? detail
        : 'No se pudo completar el registro.';
      setError(message);
    } finally {
      // Pase lo que pase, vuelve a habilitar el botón
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div style={{ marginBottom: '1.5rem' }}>
          <h1 className="page-title">Crear cuenta</h1>
          <p className="page-subtitle">Registrate para reservar tus turnos</p>
        </div>

        {/* Muestra el mensaje de error solo si existe */}
        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="form-stack">
          <div className="form-group">
            <label htmlFor="fullName">Nombre completo</label>
            <input
              id="fullName"
              type="text"
              placeholder="Ej: Juan Pérez"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              placeholder="tu@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="phone">Teléfono (opcional)</label>
            <input
              id="phone"
              type="text"
              placeholder="Ej: 341 555-1234"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Contraseña</label>
            <input
              id="password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" disabled={submitting} className="btn btn-primary btn-full">
            {submitting ? 'Creando cuenta...' : 'Registrarse'}
          </button>
        </form>

        <p className="auth-footer">
          ¿Ya tenés cuenta? <Link to="/login">Iniciá sesión</Link>
        </p>
      </div>
    </div>
  );
}