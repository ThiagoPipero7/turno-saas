from sqlalchemy import (
    Column,
    Integer,
    String,
    ForeignKey,
    Table,
    Time,
    Boolean,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship

from app.db.base import Base

# Tabla intermedia para la relación Muchos-a-Muchos (N:M) entre Profesionales y Servicios:
# Un profesional puede hacer varios servicios, y un servicio lo pueden hacer varios profesionales.
professional_services = Table(
    "professional_services",
    Base.metadata,
    Column("professional_id", ForeignKey("professionals.id"), primary_key=True),
    Column("service_id", ForeignKey("services.id"), primary_key=True),
)


class Professional(Base):
    __tablename__ = "professionals"

    id = Column(Integer, primary_key=True, index=True)
    # Relación 1:1 con User (unique=True asegura que un usuario no tenga dos perfiles de profesional)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    specialty = Column(String(120), nullable=True)  # Ej: "Kinesiología", "Colorimetría"
    bio = Column(String(500), nullable=True)        # Breve descripción para mostrar al cliente
    is_active = Column(Boolean, default=True, nullable=False)

    # Relaciones de SQLAlchemy (no crean columnas, permiten acceder a objetos relacionados en Python)
    user = relationship("User")  # ej: prof.user.full_name
    services = relationship("Service", secondary=professional_services)  # ej: prof.services
    # cascade="all, delete-orphan" -> si se borra un profesional, se borran sus horarios automáticamente
    schedules = relationship(
        "WorkingSchedule", back_populates="professional", cascade="all, delete-orphan"
    )


class WorkingSchedule(Base):
    """Horarios habituales de trabajo de cada profesional por día de la semana."""
    __tablename__ = "working_schedules"
    # Evita duplicar dos registros para el mismo profesional el mismo día
    __table_args__ = (
        UniqueConstraint("professional_id", "day_of_week", name="uq_prof_day"),
    )

    id = Column(Integer, primary_key=True, index=True)
    professional_id = Column(Integer, ForeignKey("professionals.id"), nullable=False)
    day_of_week = Column(Integer, nullable=False)  # 0 = Lunes, 1 = Martes ... 6 = Domingo
    start_time = Column(Time, nullable=False)      # Hora de entrada (ej: 09:00)
    end_time = Column(Time, nullable=False)        # Hora de salida (ej: 18:00)
    is_active = Column(Boolean, default=True, nullable=False)  # Por si ese día no atiende temporalmente

    # Relación inversa para acceder al profesional desde el horario
    professional = relationship("Professional", back_populates="schedules")