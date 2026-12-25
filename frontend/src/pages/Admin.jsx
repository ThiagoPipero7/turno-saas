import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function Admin() {
  const { user, logout } = useAuth();

  // Pestaña activa: 'services' o 'professionals'
  const [activeTab, setActiveTab] = useState('services');

  // Datos traídos del backend
  const [services, setServices] = useState([]);
  const [professionals, setProfessionals] = useState([]);

  // Mensajes de feedback
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // --- Estados del formulario: Crear Servicio ---
  const [srvName, setSrvName] = useState('');
  const [srvDescription, setSrvDescription] = useState('');
  const [srvDuration, setSrvDuration] = useState(30);
  const [srvPrice, setSrvPrice] = useState('');

  // --- Estados del formulario: Crear Profesional ---
  const [profUserId, setProfUserId] = useState('');
  const [profSpecialty, setProfSpecialty] = useState('');
  const [profBio, setProfBio] = useState('');

  // --- Estados del formulario: Asignar Servicio a Profesional ---
  const [assignProfId, setAssignProfId] = useState('');
  const [assignServiceId, setAssignServiceId] = useState('');

  // --- Estados del formulario: Agregar Horario Laboral ---
  const [schedProfId, setSchedProfId] = useState('');
  const [schedDay, setSchedDay] = useState(0); // 0 = Lunes ... 6 = Domingo
  const [schedStart, setSchedStart] = useState('09:00');
  const [schedEnd, setSchedEnd] = useState('18:00');

  // Nombres de los días para mostrar en el selector de horarios
  const dayNames = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

  // Carga inicial de servicios y profesionales
  const loadData = async () => {
    try {
      const [srvRes, profRes] = await Promise.all([
        api.get('/services/'),
        api.get('/professionals/'),
      ]);
      setServices(srvRes.data);
      setProfessionals(profRes.data);
    } catch (err) {
      setError('Error al cargar los datos del panel.');
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Limpia mensajes antes de ejecutar una nueva acción
  const resetFeedback = () => {
    setMessage('');
    setError('');
  };

  // Crear un nuevo servicio (POST /services/)
  const handleCreateService = async (e) => {
    e.preventDefault();
    resetFeedback();
    try {
      await api.post('/services/', {
        name: srvName,
        description: srvDescription || null,
        duration_minutes: Number(srvDuration),
        price: Number(srvPrice),
      });
      setMessage('¡Servicio creado con éxito!');
      setSrvName('');
      setSrvDescription('');
      setSrvDuration(30);
      setSrvPrice('');
      await loadData();
    } catch (err) {
      setError(err.response?.data?.detail || 'No se pudo crear el servicio.');
    }
  };

  // Eliminar un servicio existente (DELETE /services/{id})
  const handleDeleteService = async (id) => {
    resetFeedback();
    try {
      await api.delete(`/services/${id}`);
      setMessage('Servicio eliminado.');
      await loadData();
    } catch (err) {
      setError(err.response?.data?.detail || 'No se pudo eliminar el servicio.');
    }
  };

  // Crear un nuevo profesional (POST /professionals/)
  const handleCreateProfessional = async (e) => {
    e.preventDefault();
    resetFeedback();
    try {
      await api.post('/professionals/', {
        user_id: Number(profUserId),
        specialty: profSpecialty,
        bio: profBio || null,
      });
      setMessage('¡Profesional creado con éxito!');
      setProfUserId('');
      setProfSpecialty('');
      setProfBio('');
      await loadData();
    } catch (err) {
      setError(err.response?.data?.detail || 'No se pudo crear el profesional.');
    }
  };

  // Asignar un servicio a un profesional (POST /professionals/{prof_id}/services/{service_id})
  const handleAssignService = async (e) => {
    e.preventDefault();
    resetFeedback();
    try {
      await api.post(`/professionals/${assignProfId}/services/${assignServiceId}`);
      setMessage('¡Servicio asignado al profesional!');
      setAssignProfId('');
      setAssignServiceId('');
    } catch (err) {
      setError(err.response?.data?.detail || 'No se pudo asignar el servicio.');
    }
  };

  // Agregar un horario laboral a un profesional (POST /professionals/{prof_id}/schedules)
  const handleAddSchedule = async (e) => {
    e.preventDefault();
    resetFeedback();
    try {
      await api.post(`/professionals/${schedProfId}/schedules`, {
        day_of_week: Number(schedDay),
        start_time: `${schedStart}:00`,
        end_time: `${schedEnd}:00`,
      });
      setMessage('¡Horario laboral agregado!');
    } catch (err) {
      setError(err.response?.data?.detail || 'No se pudo agregar el horario.');
    }
  };

  return (
    <div style={{ maxWidth: '900px', margin: '2rem auto', padding: '0 1rem', fontFamily: 'sans-serif' }}>
      {/* Cabecera del panel */}
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', borderBottom: '1px solid #ddd', paddingBottom: '1rem' }}>
        <div>
          <h2 style={{ margin: 0 }}>Panel de Admin</h2>
          <small style={{ color: '#aaa' }}>Conectado como {user?.full_name || user?.email}</small>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <Link to="/" style={{ padding: '0.5rem 1rem', textDecoration: 'none', border: '1px solid #888', borderRadius: '4px', color: 'inherit' }}>
            Volver a Turnos
          </Link>
          <button onClick={logout} style={{ padding: '0.5rem 1rem', cursor: 'pointer' }}>
            Cerrar sesión
          </button>
        </div>
      </header>

      {/* Mensajes de éxito o error */}
      {message && <p style={{ color: 'green', background: '#e8f5e9', padding: '0.75rem', borderRadius: '6px' }}>{message}</p>}
      {error && <p style={{ color: '#b71c1c', background: '#ffebee', padding: '0.75rem', borderRadius: '6px' }}>{error}</p>}

      {/* Selector de pestañas */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem' }}>
        <button
          onClick={() => { setActiveTab('services'); resetFeedback(); }}
          style={{
            padding: '0.6rem 1.2rem',
            cursor: 'pointer',
            background: activeTab === 'services' ? '#1976d2' : '#333',
            color: '#fff',
            border: 'none',
            borderRadius: '6px',
          }}
        >
          Servicios
        </button>
        <button
          onClick={() => { setActiveTab('professionals'); resetFeedback(); }}
          style={{
            padding: '0.6rem 1.2rem',
            cursor: 'pointer',
            background: activeTab === 'professionals' ? '#1976d2' : '#333',
            color: '#fff',
            border: 'none',
            borderRadius: '6px',
          }}
        >
          Profesionales
        </button>
      </div>

      {/* ================== PESTAÑA: SERVICIOS ================== */}
      {activeTab === 'services' && (
        <div>
          <section style={{ marginBottom: '2rem', padding: '1.5rem', border: '1px solid #555', borderRadius: '8px' }}>
            <h3>Nuevo Servicio</h3>
            <form onSubmit={handleCreateService} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <input
                type="text"
                placeholder="Nombre del servicio (ej: Corte de pelo)"
                value={srvName}
                onChange={(e) => setSrvName(e.target.value)}
                required
                style={{ padding: '0.5rem' }}
              />
              <input
                type="text"
                placeholder="Descripción (opcional)"
                value={srvDescription}
                onChange={(e) => setSrvDescription(e.target.value)}
                style={{ padding: '0.5rem' }}
              />
              <div style={{ display: 'flex', gap: '1rem' }}>
                <input
                  type="number"
                  placeholder="Duración (min)"
                  value={srvDuration}
                  onChange={(e) => setSrvDuration(e.target.value)}
                  required
                  style={{ padding: '0.5rem', flex: 1 }}
                />
                <input
                  type="number"
                  step="0.01"
                  placeholder="Precio"
                  value={srvPrice}
                  onChange={(e) => setSrvPrice(e.target.value)}
                  required
                  style={{ padding: '0.5rem', flex: 1 }}
                />
              </div>
              <button type="submit" style={{ padding: '0.75rem', background: '#1976d2', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>
                Crear Servicio
              </button>
            </form>
          </section>

          <section>
            <h3>Servicios actuales</h3>
            {services.length === 0 ? (
              <p>No hay servicios cargados.</p>
            ) : (
              <ul style={{ listStyle: 'none', padding: 0 }}>
                {services.map((s) => (
                  <li key={s.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem', marginBottom: '0.5rem', border: '1px solid #555', borderRadius: '6px' }}>
                    <div>
                      <strong>#{s.id} — {s.name}</strong> ({s.duration_minutes} min - ${s.price})
                      {s.description && <div style={{ fontSize: '0.9rem', color: '#aaa' }}>{s.description}</div>}
                    </div>
                    <button
                      onClick={() => handleDeleteService(s.id)}
                      style={{ padding: '0.4rem 0.8rem', background: '#d32f2f', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                    >
                      Eliminar
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {/* ================== PESTAÑA: PROFESIONALES ================== */}
      {activeTab === 'professionals' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          {/* Formulario 1: Crear profesional */}
          <section style={{ padding: '1.5rem', border: '1px solid #555', borderRadius: '8px' }}>
            <h3>Nuevo Profesional</h3>
            <form onSubmit={handleCreateProfessional} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <input
                type="number"
                placeholder="User ID (ID del usuario en la BD)"
                value={profUserId}
                onChange={(e) => setProfUserId(e.target.value)}
                required
                style={{ padding: '0.5rem' }}
              />
              <input
                type="text"
                placeholder="Especialidad (ej: Barbero)"
                value={profSpecialty}
                onChange={(e) => setProfSpecialty(e.target.value)}
                required
                style={{ padding: '0.5rem' }}
              />
              <input
                type="text"
                placeholder="Bio (opcional)"
                value={profBio}
                onChange={(e) => setProfBio(e.target.value)}
                style={{ padding: '0.5rem' }}
              />
              <button type="submit" style={{ padding: '0.75rem', background: '#1976d2', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>
                Crear Profesional
              </button>
            </form>
          </section>

          {/* Formulario 2: Asignar servicio a profesional */}
          <section style={{ padding: '1.5rem', border: '1px solid #555', borderRadius: '8px' }}>
            <h3>Asignar Servicio a Profesional</h3>
            <form onSubmit={handleAssignService} style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <select value={assignProfId} onChange={(e) => setAssignProfId(e.target.value)} required style={{ padding: '0.5rem', flex: 1 }}>
                <option value="">-- Elegí un profesional --</option>
                {professionals.map((p) => (
                  <option key={p.id} value={p.id}>
                    #{p.id} — {p.specialty}
                  </option>
                ))}
              </select>
              <select value={assignServiceId} onChange={(e) => setAssignServiceId(e.target.value)} required style={{ padding: '0.5rem', flex: 1 }}>
                <option value="">-- Elegí un servicio --</option>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    #{s.id} — {s.name}
                  </option>
                ))}
              </select>
              <button type="submit" style={{ padding: '0.5rem 1.2rem', background: '#1976d2', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>
                Asignar
              </button>
            </form>
          </section>

          {/* Formulario 3: Agregar horario laboral */}
          <section style={{ padding: '1.5rem', border: '1px solid #555', borderRadius: '8px' }}>
            <h3>Agregar Horario Laboral</h3>
            <form onSubmit={handleAddSchedule} style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <select value={schedProfId} onChange={(e) => setSchedProfId(e.target.value)} required style={{ padding: '0.5rem', flex: 1 }}>
                <option value="">-- Elegí un profesional --</option>
                {professionals.map((p) => (
                  <option key={p.id} value={p.id}>
                    #{p.id} — {p.specialty}
                  </option>
                ))}
              </select>
              <select value={schedDay} onChange={(e) => setSchedDay(e.target.value)} style={{ padding: '0.5rem' }}>
                {dayNames.map((day, idx) => (
                  <option key={idx} value={idx}>{day}</option>
                ))}
              </select>
              <input type="time" value={schedStart} onChange={(e) => setSchedStart(e.target.value)} required style={{ padding: '0.5rem' }} />
              <span>a</span>
              <input type="time" value={schedEnd} onChange={(e) => setSchedEnd(e.target.value)} required style={{ padding: '0.5rem' }} />
              <button type="submit" style={{ padding: '0.5rem 1.2rem', background: '#1976d2', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>
                Guardar Horario
              </button>
            </form>
          </section>

          {/* Listado de profesionales actuales */}
          <section>
            <h3>Profesionales actuales</h3>
            {professionals.length === 0 ? (
              <p>No hay profesionales cargados.</p>
            ) : (
              <ul style={{ listStyle: 'none', padding: 0 }}>
                {professionals.map((p) => (
                  <li key={p.id} style={{ padding: '1rem', marginBottom: '0.5rem', border: '1px solid #555', borderRadius: '6px' }}>
                    <strong>#{p.id} — {p.specialty}</strong> (User ID: {p.user_id})
                    {p.bio && <div style={{ fontSize: '0.9rem', color: '#aaa' }}>{p.bio}</div>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  );
}