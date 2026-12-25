import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api/client';

export default function Register() {
  // Hook de React Router para redirigir al usuario después del registro
  const navigate = useNavigate();

  // Estados locales para los campos del formulario
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Estados para feedback visual (mensaje de error y botón de carga)
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Envía los datos al backend para crear el usuario nuevo
  const handleSubmit = async (e) => {
    e.preventDefault(); // Evita que el navegador recargue la página
    setError('');       // Limpia cualquier error anterior
    setLoading(true);   // Deshabilita el botón mientras responde la API

    try {
      // Llama al endpoint de registro enviando los campos que espera FastAPI
      await api.post('/auth/register', {
        full_name: fullName,
        email,
        password,
      });

      // Si todo salió bien, redirige a la pantalla de login
      navigate('/login');
    } catch (err) {
      // Muestra el detalle del error devuelto por el backend (o un mensaje genérico)
      setError(
        err.response?.data?.detail || 'No se pudo crear la cuenta. Verificá los datos.'
      );
    } finally {
      // Vuelve a habilitar el botón sin importar si tuvo éxito o falló
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '400px', margin: '4rem auto', padding: '2rem', border: '1px solid #ddd', borderRadius: '8px', fontFamily: 'sans-serif' }}>
      <h2 style={{ textAlign: 'center', marginBottom: '1.5rem' }}>Crear Cuenta</h2>

      {/* Formulario controlado por estado */}
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {/* Campo: Nombre completo */}
        <div>
          <label>Nombre completo</label>
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
            style={{ width: '100%', padding: '0.5rem', marginTop: '0.25rem' }}
          />
        </div>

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

        {/* Mensaje de error si la petición falla */}
        {error && <p style={{ color: '#d32f2f', margin: 0 }}>{error}</p>}

        {/* Botón de envío */}
        <button
          type="submit"
          disabled={loading}
          style={{
            padding: '0.75rem',
            background: '#1976d2',
            color: '#fff',
            border: 'none',
            borderRadius: '6px',
            cursor: loading ? 'not-allowed' : 'pointer',
          }}
        >
          {loading ? 'Registrando...' : 'Registrarse'}
        </button>
      </form>

      {/* Enlace para volver al login si ya tiene cuenta */}
      <p style={{ textAlign: 'center', marginTop: '1rem' }}>
        ¿Ya tenés cuenta? <Link to="/login">Iniciar sesión</Link>
      </p>
    </div>
  );
}