import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  // Estados locales para los campos del formulario
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Estados para feedback visual (mensaje de error y estado de envío)
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Función de login del contexto global y hook de navegación
  const { login } = useAuth();
  const navigate = useNavigate();

  // Maneja el envío del formulario de inicio de sesión
  const handleSubmit = async (e) => {
    e.preventDefault(); // Evita que el navegador recargue la página
    setError('');       // Limpia errores previos
    setSubmitting(true); // Deshabilita el botón mientras responde el backend

    try {
      // Llama al login del AuthContext (guarda el token y carga el usuario)
      await login(email, password);
      navigate('/'); // Si sale bien, redirige al inicio (reservas)
    } catch (err) {
      // Muestra el error del backend o un mensaje genérico si falla
      setError(
        err.response?.data?.detail || 'Email o contraseña incorrectos'
      );
    } finally {
      // Vuelve a habilitar el botón sin importar el resultado
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: '400px', margin: '4rem auto', padding: '2rem', border: '1px solid #ddd', borderRadius: '8px', fontFamily: 'sans-serif' }}>
      <h2 style={{ textAlign: 'center', marginBottom: '1.5rem' }}>Iniciar Sesión</h2>

      {/* Formulario controlado de inicio de sesión */}
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {/* Campo: Email */}
        <div>
          <label>Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            style={{ width: '100%', padding: '0.5rem', marginTop: '0.25rem' }}
          />
        </div>

        {/* Campo: Contraseña */}
        <div>
          <label>Contraseña</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            style={{ width: '100%', padding: '0.5rem', marginTop: '0.25rem' }}
          />
        </div>

        {/* Mensaje de error si falló el login */}
        {error && <p style={{ color: '#d32f2f', margin: 0 }}>{error}</p>}

        {/* Botón de envío */}
        <button
          type="submit"
          disabled={submitting}
          style={{
            padding: '0.75rem',
            cursor: submitting ? 'not-allowed' : 'pointer',
          }}
        >
          {submitting ? 'Ingresando...' : 'Ingresar'}
        </button>
      </form>

      {/* Enlace para ir a la pantalla de registro */}
      <p style={{ textAlign: 'center', marginTop: '1rem' }}>
        ¿No tenés cuenta? <Link to="/register">Crear cuenta</Link>
      </p>
    </div>
  );
}