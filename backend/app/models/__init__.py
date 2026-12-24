# Re-exportamos todos los modelos en un solo lugar.
# Esto es clave para que Alembic (al hacer migraciones) encuentre todas las tablas automáticamente.
from app.models.user import User, UserRole
from app.models.service import Service
from app.models.professional import Professional, WorkingSchedule, professional_services
from app.models.appointment import Appointment, AppointmentStatus

__all__ = [
    "User",
    "UserRole",
    "Service",
    "Professional",
    "WorkingSchedule",
    "professional_services",
    "Appointment",
    "AppointmentStatus",
]