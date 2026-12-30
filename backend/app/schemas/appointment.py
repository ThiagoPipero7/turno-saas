from datetime import datetime
from pydantic import BaseModel, ConfigDict


# Schema de entrada: lo que envía el cliente al reservar un turno
class AppointmentCreate(BaseModel):
    professional_id: int       # ID del profesional con el que quiere atenderse
    service_id: int            # ID del servicio elegido (define la duración del turno)
    start_datetime: datetime   # Fecha y hora de inicio solicitada
    notes: str | None = None   # Observaciones opcionales del cliente


# Schema de salida: lo que devuelve la API al cliente
class AppointmentRead(BaseModel):
    id: int
    client_id: int                  # ID del usuario autenticado que reservó
    client_name: str | None = None  # Nombre y apellido del cliente (para el panel admin)
    professional_id: int
    service_id: int
    start_datetime: datetime
    end_datetime: datetime          # Calculado automáticamente en el backend según el servicio
    status: str                     # Ej: CONFIRMED, CANCELLED
    notes: str | None = None

    # Permite convertir objetos SQLAlchemy directamente a JSON de respuesta
    model_config = ConfigDict(from_attributes=True)