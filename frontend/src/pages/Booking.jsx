import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function Booking() {
  const { user, logout } = useAuth();

  const [services, setServices] = useState([]);
  const [professionals, setProfessionals] = useState([]);
  const [myAppointments, setMyAppointments] = useState([]);

  const [selectedService, setSelectedService] = useState('');
  const [selectedProfessional, setSelectedProfessional] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [slots, setSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [notes, setNotes] = useState('');

  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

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

  const refreshMyAppointments = async () => {
    const res = await api.get('/appointments/my');
    setMyAppointments(res.data);
  };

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

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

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
                  {p.specialty || `Profesional #${p.id}`}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Fecha</label>
            <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} required />
          </div>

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

      <section>
        <h2 className="card-title">Mis turnos</h2>
        {myAppointments.length === 0 ? (
          <p className="page-subtitle">Todavía no tenés turnos registrados.</p>
        ) : (
          <ul className="item-list">
            {myAppointments.map((appt) => (
              <li key={appt.id} className="item-card">
                <div>
                  <strong>Turno #{appt.id}</strong> — {appt.start_datetime.replace('T', ' ').slice(0, 16)}
                  <div className="item-meta">
                    Estado: <strong>{appt.status}</strong>{appt.notes ? ` · ${appt.notes}` : ''}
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