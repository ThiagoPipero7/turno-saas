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

  // Cargar servicios, profesionales y mis turnos al entrar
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

  // Buscar horarios disponibles cada vez que cambia servicio, profesional o fecha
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

  // Recargar la lista de mis turnos
  const refreshMyAppointments = async () => {
    const res = await api.get('/appointments/my');
    setMyAppointments(res.data);
  };

  // Crear un nuevo turno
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
      // Volver a consultar disponibilidad para que desaparezca el horario ocupado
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

  // Cancelar un turno existente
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
    <div style={{ maxWidth: '800px', margin: '2rem auto', padding: '0 1rem', fontFamily: 'sans-serif' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', borderBottom: '1px solid #ddd', paddingBottom: '1rem' }}>
        <h2>Turnos SaaS — Hola, {user?.full_name || user?.email}</h2>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          {/* Mostrar enlace al Panel Admin únicamente si el usuario tiene rol admin */}
          {user?.role === 'admin' && (
            <Link
              to="/admin"
              style={{
                padding: '0.5rem 1rem',
                textDecoration: 'none',
                border: '1px solid #888',
                borderRadius: '4px',
                color: 'inherit',
              }}
            >
              Panel Admin
            </Link>
          )}
          <button onClick={logout} style={{ padding: '0.5rem 1rem', cursor: 'pointer' }}>Cerrar sesión</button>
        </div>
      </header>

      {message && <p style={{ color: 'green', background: '#e8f5e9', padding: '0.75rem', borderRadius: '6px' }}>{message}</p>}
      {error && <p style={{ color: '#b71c1c', background: '#ffebee', padding: '0.75rem', borderRadius: '6px' }}>{error}</p>}

      <section style={{ marginBottom: '3rem', padding: '1.5rem', border: '1px solid #ddd', borderRadius: '8px' }}>
        <h3>Reservar un nuevo turno</h3>
        <form onSubmit={handleBook} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <label>Servicio: </label>
            <select value={selectedService} onChange={(e) => setSelectedService(e.target.value)} required style={{ padding: '0.5rem', width: '100%' }}>
              <option value="">-- Elegí un servicio --</option>
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.duration_minutes} min - ${s.price})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label>Profesional: </label>
            <select value={selectedProfessional} onChange={(e) => setSelectedProfessional(e.target.value)} required style={{ padding: '0.5rem', width: '100%' }}>
              <option value="">-- Elegí un profesional --</option>
              {professionals.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.specialty || `Profesional #${p.id}`}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label>Fecha: </label>
            <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} required style={{ padding: '0.5rem', width: '100%' }} />
          </div>

          {selectedDate && selectedProfessional && selectedService && (
            <div>
              <label>Horarios disponibles:</label>
              {slots.length === 0 ? (
                <p style={{ color: '#666' }}>No hay turnos libres para esa fecha.</p>
              ) : (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.5rem' }}>
                  {slots.map((slot) => (
                    <button
                      type="button"
                      key={slot}
                      onClick={() => setSelectedSlot(slot)}
                      style={{
                        padding: '0.5rem 1rem',
                        cursor: 'pointer',
                        background: selectedSlot === slot ? '#1976d2' : '#f5f5f5',
                        color: selectedSlot === slot ? '#fff' : '#000',
                        border: '1px solid #ccc',
                        borderRadius: '4px',
                      }}
                    >
                      {slot.slice(0, 5)}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div>
            <label>Notas (opcional): </label>
            <input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Alguna aclaración..." style={{ padding: '0.5rem', width: '100%' }} />
          </div>

          <button type="submit" disabled={!selectedSlot} style={{ padding: '0.75rem', cursor: selectedSlot ? 'pointer' : 'not-allowed', background: '#1976d2', color: '#fff', border: 'none', borderRadius: '6px' }}>
            Confirmar Turno
          </button>
        </form>
      </section>

      <section>
        <h3>Mis turnos</h3>
        {myAppointments.length === 0 ? (
          <p>Todavía no tenés turnos registrados.</p>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0 }}>
            {myAppointments.map((appt) => (
              <li key={appt.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem', marginBottom: '0.5rem', border: '1px solid #ddd', borderRadius: '6px' }}>
                <div>
                  <strong>Turno #{appt.id}</strong> — {appt.start_datetime.replace('T', ' ').slice(0, 16)} <br />
                  Estado: <strong>{appt.status}</strong> {appt.notes ? `| ${appt.notes}` : ''}
                </div>
                {appt.status !== 'cancelled' && (
                  <button onClick={() => handleCancel(appt.id)} style={{ padding: '0.4rem 0.8rem', background: '#d32f2f', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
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