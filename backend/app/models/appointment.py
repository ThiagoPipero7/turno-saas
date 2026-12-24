import enum
from sqlalchemy import Column, Integer, ForeignKey, DateTime, Enum, String, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.db.base import Base


# Estados posibles del ciclo de vida de un turno
class AppointmentStatus(str, enum.Enum):
    PENDING = "pending"        # Reservado, esperando confirmación
    CONFIRMED = "confirmed"    # Confirmado por el profesional/admin
    CANCELLED = "cancelled"    # Cancelado (libera el horario)
    COMPLETED = "completed"    # Turno ya atendido/finalizado


class Appointment(Base):
    __tablename__ = "appointments"

    id = Column(Integer, primary_key=True, index=True)

    # Claves foráneas que conectan las 3 entidades principales del turno
    client_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    professional_id = Column(Integer, ForeignKey("professionals.id"), nullable=False)
    service_id = Column(Integer, ForeignKey("services.id"), nullable=False)

    # Guardamos inicio y fin con zona horaria para detectar solapamientos de forma exacta
    start_datetime = Column(DateTime(timezone=True), nullable=False, index=True)
    end_datetime = Column(DateTime(timezone=True), nullable=False)

    status = Column(
        Enum(AppointmentStatus),
        default=AppointmentStatus.PENDING,
        nullable=False,
    )
    notes = Column(Text, nullable=True)                # Comentarios del cliente al reservar
    cancellation_reason = Column(String(255), nullable=True)  # Motivo si se cancela
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relaciones para traer fácilmente datos completos en los endpoints
    client = relationship("User")
    professional = relationship("Professional")
    service = relationship("Service")