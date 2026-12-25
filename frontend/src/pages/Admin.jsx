import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function Admin() {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('services');
  const [services, setServices] = useState([]);
  const [professionals, setProfessionals] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Estados: Crear Servicio
  const [srvName, setSrvName] = useState('');
  const [srvDescription, setSrvDescription] = useState('');
  const [srvDuration, setSrvDuration] = useState(30);
  const [srvPrice, setSrvPrice] = useState('');

  // Estados: Crear Profesional
  const [profUserId, setProfUserId] = useState('');
  const [profSpecialty, setProfSpecialty] = useState('');
  const [profBio, setProfBio] = useState('');

  // Estados: Asignar Servicio
  const [assignProfId, setAssignProfId] = useState('');
  const [assignServiceId, setAssignServiceId] = useState('');

  // Estados: Agregar Horario
  const [schedProfId, setSchedProfId] = useState('');
  const [schedDay, setSchedDay] = useState(0);
  const [schedStart, setSchedStart] = useState('09:00');
  const [schedEnd, setSchedEnd] = useState('18:00');

  const dayNames = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

  const loadData = async () => {
    try {
      const [srvRes, profRes, apptRes] = await Promise.all([
        api.get('/services/'),
        api.get('/professionals/'),
        api.get('/appointments/'),
      ]);
      setServices(srvRes.data);
      setProfessionals(profRes.data);
      setAppointments(apptRes.data);
    } catch (err) {
      setError('Error al cargar los datos del panel.');
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const resetFeedback = () => {
    setMessage('');
    setError('');
  };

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

  const handleCancelAppointment = async (id) => {
    resetFeedback();
    try {
      await api.patch(`/appointments/${id}/cancel`);
      setMessage('Turno cancelado.');
      await loadData();
    } catch (err) {
      setError(err.response?.data?.detail || 'No se pudo cancelar el turno.');
    }
  };

  return (
    <div className="container">
      <header className="page-header">
        <div>
          <h1 className="page-title">Panel de Admin</h1>
          <p className="page-subtitle">Conectado como {user?.full_name || user?.email}</p>
        </div>
        <div className="header-actions">
          <Link to="/" className="btn btn-secondary">Volver a Turnos</Link>
          <button onClick={logout} className="btn btn-secondary">Cerrar sesión</button>
        </div>
      </header>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="tabs">
        <button
          onClick={() => { setActiveTab('services'); resetFeedback(); }}
          className={`btn ${activeTab === 'services' ? 'btn-primary' : 'btn-secondary'}`}
        >
          Servicios
        </button>
        <button
          onClick={() => { setActiveTab('professionals'); resetFeedback(); }}
          className={`btn ${activeTab === 'professionals' ? 'btn-primary' : 'btn-secondary'}`}
        >
          Profesionales
        </button>
        <button
          onClick={() => { setActiveTab('appointments'); resetFeedback(); }}
          className={`btn ${activeTab === 'appointments' ? 'btn-primary' : 'btn-secondary'}`}
        >
          Turnos ({appointments.length})
        </button>
      </div>

      {activeTab === 'services' && (
        <div>
          <section className="card">
            <h2 className="card-title">Nuevo Servicio</h2>
            <form onSubmit={handleCreateService} className="form-stack">
              <input
                type="text"
                placeholder="Nombre del servicio (ej: Corte de pelo)"
                value={srvName}
                onChange={(e) => setSrvName(e.target.value)}
                required
              />
              <input
                type="text"
                placeholder="Descripción (opcional)"
                value={srvDescription}
                onChange={(e) => setSrvDescription(e.target.value)}
              />
              <div className="form-row">
                <input
                  type="number"
                  placeholder="Duración (min)"
                  value={srvDuration}
                  onChange={(e) => setSrvDuration(e.target.value)}
                  required
                />
                <input
                  type="number"
                  step="0.01"
                  placeholder="Precio"
                  value={srvPrice}
                  onChange={(e) => setSrvPrice(e.target.value)}
                  required
                />
              </div>
              <button type="submit" className="btn btn-primary btn-full">Crear Servicio</button>
            </form>
          </section>

          <section>
            <h2 className="card-title">Servicios actuales</h2>
            {services.length === 0 ? (
              <p className="page-subtitle">No hay servicios cargados.</p>
            ) : (
              <ul className="item-list">
                {services.map((s) => (
                  <li key={s.id} className="item-card">
                    <div>
                      <strong>#{s.id} — {s.name}</strong>
                      <div className="item-meta">
                        {s.duration_minutes} min · ${s.price}
                        {s.description ? ` — ${s.description}` : ''}
                      </div>
                    </div>
                    <button onClick={() => handleDeleteService(s.id)} className="btn btn-danger">
                      Eliminar
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {activeTab === 'professionals' && (
        <div>
          <section className="card">
            <h2 className="card-title">Nuevo Profesional</h2>
            <form onSubmit={handleCreateProfessional} className="form-stack">
              <input
                type="number"
                placeholder="User ID (ID del usuario en la BD)"
                value={profUserId}
                onChange={(e) => setProfUserId(e.target.value)}
                required
              />
              <input
                type="text"
                placeholder="Especialidad (ej: Barbero)"
                value={profSpecialty}
                onChange={(e) => setProfSpecialty(e.target.value)}
                required
              />
              <input
                type="text"
                placeholder="Bio (opcional)"
                value={profBio}
                onChange={(e) => setProfBio(e.target.value)}
              />
              <button type="submit" className="btn btn-primary btn-full">Crear Profesional</button>
            </form>
          </section>

          <section className="card">
            <h2 className="card-title">Asignar Servicio a Profesional</h2>
            <form onSubmit={handleAssignService} className="form-row">
              <select value={assignProfId} onChange={(e) => setAssignProfId(e.target.value)} required>
                <option value="">-- Elegí un profesional --</option>
                {professionals.map((p) => (
                  <option key={p.id} value={p.id}>#{p.id} — {p.specialty}</option>
                ))}
              </select>
              <select value={assignServiceId} onChange={(e) => setAssignServiceId(e.target.value)} required>
                <option value="">-- Elegí un servicio --</option>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>#{s.id} — {s.name}</option>
                ))}
              </select>
              <button type="submit" className="btn btn-primary" style={{ flex: '0 0 auto' }}>Asignar</button>
            </form>
          </section>

          <section className="card">
            <h2 className="card-title">Agregar Horario Laboral</h2>
            <form onSubmit={handleAddSchedule} className="form-stack">
              <div className="form-row">
                <select value={schedProfId} onChange={(e) => setSchedProfId(e.target.value)} required>
                  <option value="">-- Elegí un profesional --</option>
                  {professionals.map((p) => (
                    <option key={p.id} value={p.id}>#{p.id} — {p.specialty}</option>
                  ))}
                </select>
                <select value={schedDay} onChange={(e) => setSchedDay(e.target.value)}>
                  {dayNames.map((day, idx) => (
                    <option key={idx} value={idx}>{day}</option>
                  ))}
                </select>
              </div>
              <div className="form-row">
                <input type="time" value={schedStart} onChange={(e) => setSchedStart(e.target.value)} required />
                <input type="time" value={schedEnd} onChange={(e) => setSchedEnd(e.target.value)} required />
                <button type="submit" className="btn btn-primary" style={{ flex: '0 0 auto' }}>Guardar Horario</button>
              </div>
            </form>
          </section>

          <section>
            <h2 className="card-title">Profesionales actuales</h2>
            {professionals.length === 0 ? (
              <p className="page-subtitle">No hay profesionales cargados.</p>
            ) : (
              <ul className="item-list">
                {professionals.map((p) => (
                  <li key={p.id} className="item-card">
                    <div>
                      <strong>#{p.id} — {p.specialty}</strong>
                      <div className="item-meta">
                        User ID: {p.user_id}{p.bio ? ` — ${p.bio}` : ''}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {activeTab === 'appointments' && (
        <section>
          <h2 className="card-title">Todos los turnos</h2>
          {appointments.length === 0 ? (
            <p className="page-subtitle">Todavía no hay turnos registrados.</p>
          ) : (
            <ul className="item-list">
              {appointments.map((appt) => (
                <li key={appt.id} className="item-card">
                  <div>
                    <strong>Turno #{appt.id}</strong> — {appt.start_datetime.replace('T', ' ').slice(0, 16)}
                    <div className="item-meta">
                      Estado: <strong>{appt.status}</strong> · Cliente ID: {appt.client_id} · Prof ID: {appt.professional_id} · Servicio ID: {appt.service_id}
                      {appt.notes ? ` · ${appt.notes}` : ''}
                    </div>
                  </div>
                  {appt.status !== 'cancelled' && (
                    <button onClick={() => handleCancelAppointment(appt.id)} className="btn btn-danger">
                      Cancelar
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}