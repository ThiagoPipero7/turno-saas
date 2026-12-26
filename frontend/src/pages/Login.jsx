import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  // Estados para guardar los datos del formulario
  const [email, setEmail] = useState('');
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
      // FastAPI espera los datos de login en formato x-www-form-urlencoded (estándar OAuth2)
      const formData = new URLSearchParams();
      formData.append('username', email);
      formData.append('password', password);

      const res = await api.post('/auth/login', formData, {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      });

      // Guarda el token JWT en el contexto/localStorage y lleva al inicio
      await login(res.data.access_token);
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
        : 'Credenciales incorrectas.';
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
          <h1 className="page-title">Iniciar sesión</h1>
          <p className="page-subtitle">Ingresá a tu cuenta de Turnos SaaS</p>
        </div>

        {/* Muestra el mensaje de error solo si existe */}
        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="form-stack">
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
            {submitting ? 'Ingresando...' : 'Entrar'}
          </button>
        </form>

        <p className="auth-footer">
          ¿No tenés cuenta? <Link to="/register">Registrate</Link>
        </p>
      </div>
    </div>
  );
}