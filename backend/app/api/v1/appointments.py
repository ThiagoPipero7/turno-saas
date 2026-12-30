from datetime import date, datetime, time, timedelta
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_db, get_current_user, get_current_admin
from app.models.appointment import Appointment, AppointmentStatus
from app.models.professional import Professional, WorkingSchedule
from app.models.service import Service
from app.models.user import User, UserRole
from app.schemas.appointment import AppointmentCreate, AppointmentRead

# Agrupamos todos los endpoints de turnos bajo /api/v1/appointments
router = APIRouter(prefix="/appointments", tags=["Appointments"])


@router.get("/", response_model=list[AppointmentRead])
def list_all_appointments(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
):
    """Lista todos los turnos del sistema ordenados por fecha (solo admin)."""
    rows = (
        db.query(Appointment, User.full_name)
        .join(User, Appointment.client_id == User.id)
        .order_by(Appointment.start_datetime.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )

    result = []
    for appt, full_name in rows:
        item = AppointmentRead.model_validate(appt)
        item.client_name = full_name
        result.append(item)
    return result


@router.get("/availability", response_model=list[time])
def get_availability(
    professional_id: int,
    service_id: int,
    target_date: date,
    db: Session = Depends(get_db),
):
    """Devuelve los horarios de inicio disponibles para un profesional, servicio y fecha."""
    # 1. Verificamos que el profesional exista y esté activo
    prof = (
        db.query(Professional)
        .filter(Professional.id == professional_id, Professional.is_active == True)
        .first()
    )
    if not prof:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Profesional no encontrado o inactivo",
        )

    # 2. Verificamos que el servicio exista, esté activo y lo ofrezca ese profesional
    service = (
        db.query(Service)
        .filter(Service.id == service_id, Service.is_active == True)
        .first()
    )
    if not service:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Servicio no encontrado o inactivo",
        )
    if service not in prof.services:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El profesional seleccionado no ofrece ese servicio",
        )

    # 3. Buscamos todos los bloques de atención (WorkingSchedule) para ese día de la semana
    day_of_week = target_date.weekday()  # 0=Lunes ... 6=Domingo
    schedules = (
        db.query(WorkingSchedule)
        .filter(
            WorkingSchedule.professional_id == prof.id,
            WorkingSchedule.day_of_week == day_of_week,
        )
        .order_by(WorkingSchedule.start_time.asc())
        .all()
    )
    if not schedules:
        # Si el profesional no atiende ese día, devolvemos lista vacía
        return []

    # 4. Traemos todos los turnos activos (no cancelados) de ese profesional en esa fecha
    day_start = datetime.combine(target_date, time.min)
    day_end = datetime.combine(target_date, time.max)
    existing_appointments = (
        db.query(Appointment)
        .filter(
            Appointment.professional_id == prof.id,
            Appointment.status != AppointmentStatus.CANCELLED,
            Appointment.start_datetime >= day_start,
            Appointment.start_datetime <= day_end,
        )
        .all()
    )

    # 5. Generamos los slots candidatos avanzando según la duración del servicio
    duration = timedelta(minutes=service.duration_minutes)
    available_slots: list[time] = []

    for sched in schedules:
        current_dt = datetime.combine(target_date, sched.start_time)
        sched_end_dt = datetime.combine(target_date, sched.end_time)

        while current_dt + duration <= sched_end_dt:
            slot_end_dt = current_dt + duration

            # Verificamos si el slot [current_dt, slot_end_dt) choca con algún turno ocupado.
            # Usamos .replace(tzinfo=None) para evitar errores si PostgreSQL devuelve fechas con UTC.
            has_conflict = any(
                appt.start_datetime.replace(tzinfo=None) < slot_end_dt
                and appt.end_datetime.replace(tzinfo=None) > current_dt
                for appt in existing_appointments
            )

            if not has_conflict:
                available_slots.append(current_dt.time())

            # Avanzamos al siguiente bloque
            current_dt += duration

    return available_slots


@router.get("/my", response_model=list[AppointmentRead])
def list_my_appointments(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Lista los turnos reservados por el usuario autenticado."""
    # Filtramos solo los turnos cuyo client_id coincida con el usuario del token JWT
    # y los ordenamos cronológicamente (del más próximo al más lejano)
    return (
        db.query(Appointment)
        .filter(Appointment.client_id == current_user.id)
        .order_by(Appointment.start_datetime.asc())
        .all()
    )


@router.post("/", response_model=AppointmentRead, status_code=status.HTTP_201_CREATED)
def create_appointment(
    appt_in: AppointmentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Crea un turno validando servicio, horario laboral y ausencia de solapamientos."""
    # 1. Verificamos que el profesional exista y esté activo
    prof = (
        db.query(Professional)
        .filter(Professional.id == appt_in.professional_id, Professional.is_active == True)
        .first()
    )
    if not prof:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Profesional no encontrado o inactivo",
        )

    # 2. Verificamos que el servicio exista y esté activo
    service = (
        db.query(Service)
        .filter(Service.id == appt_in.service_id, Service.is_active == True)
        .first()
    )
    if not service:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Servicio no encontrado o inactivo",
        )

    # 3. Verificamos en la relación muchos-a-muchos que ese profesional realice ese servicio
    if service not in prof.services:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El profesional seleccionado no ofrece ese servicio",
        )

    # 4. Calculamos la hora de fin sumando la duración del servicio a la hora de inicio
    start_dt = appt_in.start_datetime
    end_dt = start_dt + timedelta(minutes=service.duration_minutes)

    # 5. Validamos que el día y el rango horario caigan dentro del WorkingSchedule del profesional
    #    weekday() devuelve 0=Lunes ... 6=Domingo
    day_of_week = start_dt.weekday()
    schedule = (
        db.query(WorkingSchedule)
        .filter(
            WorkingSchedule.professional_id == prof.id,
            WorkingSchedule.day_of_week == day_of_week,
            WorkingSchedule.start_time <= start_dt.time(),
            WorkingSchedule.end_time >= end_dt.time(),
        )
        .first()
    )
    if not schedule:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El profesional no atiende en ese día u horario",
        )

    # 6. Verificamos que no haya solapamiento con otro turno no cancelado del mismo profesional.
    #    Dos intervalos [A_start, A_end) y [B_start, B_end) se solapan si:
    #    A_start < B_end  Y  A_end > B_start
    overlapping = (
        db.query(Appointment)
        .filter(
            Appointment.professional_id == prof.id,
            Appointment.status != AppointmentStatus.CANCELLED,
            Appointment.start_datetime < end_dt,
            Appointment.end_datetime > start_dt,
        )
        .first()
    )
    if overlapping:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Ya existe un turno reservado en ese horario",
        )

    # 7. Creamos el turno asociado al usuario autenticado y lo guardamos en PostgreSQL
    new_appt = Appointment(
        client_id=current_user.id,
        professional_id=prof.id,
        service_id=service.id,
        start_datetime=start_dt,
        end_datetime=end_dt,
        status=AppointmentStatus.CONFIRMED,
        notes=appt_in.notes,
    )
    db.add(new_appt)
    db.commit()
    db.refresh(new_appt)  # Recarga el objeto con el ID generado por la BD
    return new_appt


@router.patch("/{appointment_id}/cancel", response_model=AppointmentRead)
def cancel_appointment(
    appointment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Cancela un turno perteneciente al usuario autenticado o cualquier turno si es admin."""
    # Buscamos el turno por su ID
    appt = db.query(Appointment).filter(Appointment.id == appointment_id).first()
    if not appt:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Turno no encontrado",
        )

    # Control de autorización: solo el dueño del turno o un admin pueden cancelarlo
    if appt.client_id != current_user.id and current_user.role != UserRole.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="No tenés permiso para cancelar este turno",
        )

    # Borrado lógico: cambiamos el estado a CANCELLED para liberar el horario
    # sin perder el historial en la base de datos
    appt.status = AppointmentStatus.CANCELLED
    db.commit()
    db.refresh(appt)
    return appt