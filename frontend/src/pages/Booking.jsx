import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function Booking() {
  // Datos del usuario autenticado y función para cerrar sesión
  const { user, logout } = useAuth();

  // Catálogos y turnos del cliente
  const [services, setServices] = useState([]);
  const [professionals, setProfessionals] = useState([]);
  const [myAppointments, setMyAppointments] = useState([]);

  // Estados del formulario de reserva
  const [selectedService, setSelectedService] = useState('');
  const [selectedProfessional, setSelectedProfessional] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [slots, setSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [notes, setNotes] = useState('');

  // Estados: Asistente rápido con IA
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  // Mensajes de feedback (éxito / error)
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Carga inicial de servicios, profesionales y turnos propios
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        const [srvRes, profRes, apptRes] = await Promise.all([
          api.get('/services/'),
          api.get('/professionals/'),
          api.get('/appointments/my'),
        ]);
        setServices(srvRes.data);
        setProfessionals(profRes.data);
        setMyAppointments(apptRes.data);
      } catch (err) {
        setError('Error al cargar los datos iniciales.');
      }
    };
    loadInitialData();
  }, []);

  // Consulta la disponibilidad horaria cada vez que cambia servicio, profesional o fecha
  useEffect(() => {
    const fetchAvailability = async () => {
      if (!selectedService || !selectedProfessional || !selectedDate) {
        setSlots([]);
        return;
      }
      setError('');
      setSelectedSlot('');
      try {
        const res = await api.get('/appointments/availability', {
          params: {
            professional_id: selectedProfessional,
            service_id: selectedService,
            target_date: selectedDate,
          },
        });
        setSlots(res.data);
      } catch (err) {
        setSlots([]);
        setError(err.response?.data?.detail || 'No se pudo consultar la disponibilidad.');
      }
    };
    fetchAvailability();
  }, [selectedService, selectedProfessional, selectedDate]);

  // Refresca la lista de turnos del usuario después de reservar o cancelar
  const refreshMyAppointments = async () => {
    const res = await api.get('/appointments/my');
    setMyAppointments(res.data);
  };

  // Busca el nombre real del servicio a partir de su ID
  const getServiceName = (id) => {
    const srv = services.find((s) => s.id === id);
    return srv ? srv.name : `Servicio #${id}`;
  };

  // Busca el nombre real y la especialidad del profesional a partir de su ID
  const getProfessionalName = (id) => {
    const prof = professionals.find((p) => p.id === id);
    if (!prof) return `Profesional #${id}`;
    if (prof.full_name) {
      return `${prof.full_name}${prof.specialty ? ` (${prof.specialty})` : ''}`;
    }
    return prof.specialty || `Profesional #${id}`;
  };

  // Devuelve una etiqueta visual (badge) en español según el estado del turno
  const getStatusBadge = (status) => {
    const map = {
      confirmed: { label: 'Confirmado', className: 'badge badge-confirmed' },
      cancelled: { label: 'Cancelado', className: 'badge badge-cancelled' },
      pending: { label: 'Pendiente', className: 'badge badge-pending' },
    };
    const info = map[status] || { label: status, className: 'badge' };
    return <span className={info.className}>{info.label}</span>;
  };

  // Envía texto natural a Gemini para autocompletar el formulario de reserva
  const handleAiSearch = async (e) => {
    e.preventDefault();
    if (!aiPrompt.trim()) return;
    setAiLoading(true);
    setMessage('');
    setError('');
    try {
      const res = await api.post('/ai/parse-booking', { prompt: aiPrompt });
      const { service_id, professional_id, target_date, message: aiMsg } = res.data;
      if (service_id) setSelectedService(String(service_id));
      if (professional_id) setSelectedProfessional(String(professional_id));
      if (target_date) setSelectedDate(target_date);
      setMessage(aiMsg || 'Formulario autocompletado con IA.');
    } catch (err) {
      setError(err.response?.data?.detail || 'No se pudo interpretar el pedido con IA.');
    } finally {
      setAiLoading(false);
    }
  };

  // Crea un nuevo turno con el horario seleccionado y actualiza la disponibilidad
  const handleBook = async (e) => {
    e.preventDefault();
    if (!selectedSlot) return;
    setMessage('');
    setError('');
    try {
      const startDatetime = `${selectedDate}T${selectedSlot}`;
      await api.post('/appointments/', {
        professional_id: Number(selectedProfessional),
        service_id: Number(selectedService),
        start_datetime: startDatetime,
        notes: notes || null,
      });
      setMessage('¡Turno reservado con éxito!');
      setSelectedSlot('');
      setNotes('');
      await refreshMyAppointments();
      const availRes = await api.get('/appointments/availability', {
        params: {
          professional_id: selectedProfessional,
          service_id: selectedService,
          target_date: selectedDate,
        },
      });
      setSlots(availRes.data);
    } catch (err) {
      setError(err.response?.data?.detail || 'Error al reservar el turno.');
    }
  };

  // Cancela un turno propio y recarga la lista
  const handleCancel = async (id) => {
    setMessage('');
    setError('');
    try {
      await api.patch(`/appointments/${id}/cancel`);
      setMessage('Turno cancelado.');
      await refreshMyAppointments();
    } catch (err) {
      setError(err.response?.data?.detail || 'No se pudo cancelar el turno.');
    }
  };

  return (
    <div className="container">
      {/* Encabezado principal con navegación */}
      <header className="page-header">
        <div>
          <h1 className="page-title">Turnos SaaS</h1>
          <p className="page-subtitle">Hola, {user?.full_name || user?.email}</p>
        </div>
        <div className="header-actions">
          {user?.role === 'admin' && (
            <Link to="/admin" className="btn btn-secondary">Panel Admin</Link>
          )}
          <button onClick={logout} className="btn btn-secondary">Cerrar sesión</button>
        </div>
      </header>

      {/* Alertas de estado */}
      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {/* Bloque: Asistente rápido con IA */}
      <section className="card">
        <h2 className="card-title">Asistente rápido (IA)</h2>
        <form onSubmit={handleAiSearch} className="form-row">
          <input
            type="text"
            placeholder='Ej: "Quiero cortarme el pelo mañana a la tarde"'
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
          />
          <button
            type="submit"
            disabled={aiLoading || !aiPrompt.trim()}
            className="btn btn-ai"
            style={{ flex: '0 0 auto' }}
          >
            {aiLoading ? 'Buscando...' : 'Autocompletar'}
          </button>
        </form>
      </section>

      {/* Bloque: Formulario de reserva manual */}
      <section className="card">
        <h2 className="card-title">Reservar un nuevo turno</h2>
        <form onSubmit={handleBook} className="form-stack">
          <div className="form-group">
            <label>Servicio</label>
            <select value={selectedService} onChange={(e) => setSelectedService(e.target.value)} required>
              <option value="">-- Elegí un servicio --</option>
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.duration_minutes} min - ${s.price})
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Profesional</label>
            <select value={selectedProfessional} onChange={(e) => setSelectedProfessional(e.target.value)} required>
              <option value="">-- Elegí un profesional --</option>
              {professionals.map((p) => (
                <option key={p.id} value={p.id}>
                  {getProfessionalName(p.id)}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Fecha</label>
            <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} required />
          </div>

          {/* Grilla de horarios disponibles */}
          {selectedDate && selectedProfessional && selectedService && (
            <div className="form-group">
              <label>Horarios disponibles</label>
              {slots.length === 0 ? (
                <p className="page-subtitle">No hay turnos libres para esa fecha.</p>
              ) : (
                <div className="slots-grid">
                  {slots.map((slot) => (
                    <button
                      type="button"
                      key={slot}
                      onClick={() => setSelectedSlot(slot)}
                      className={`slot-btn ${selectedSlot === slot ? 'active' : ''}`}
                    >
                      {slot.slice(0, 5)}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="form-group">
            <label>Notas (opcional)</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Alguna aclaración..."
            />
          </div>

          <button type="submit" disabled={!selectedSlot} className="btn btn-primary btn-full">
            Confirmar Turno
          </button>
        </form>
      </section>

      {/* Bloque: Lista de turnos del usuario */}
      <section>
        <h2 className="card-title">Mis turnos</h2>
        {myAppointments.length === 0 ? (
          <p className="page-subtitle">Todavía no tenés turnos registrados.</p>
        ) : (
          <ul className="item-list">
            {myAppointments.map((appt) => (
              <li key={appt.id} className="item-card">
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                    <strong>{getServiceName(appt.service_id)}</strong>
                    {getStatusBadge(appt.status)}
                  </div>
                  <div className="item-meta">
                    {appt.start_datetime.replace('T', ' ').slice(0, 16)} · {getProfessionalName(appt.professional_id)}
                    {appt.notes ? ` · ${appt.notes}` : ''}
                  </div>
                </div>
                {appt.status !== 'cancelled' && (
                  <button onClick={() => handleCancel(appt.id)} className="btn btn-danger">
                    Cancelar
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}