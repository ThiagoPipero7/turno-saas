from datetime import time
from pydantic import BaseModel, ConfigDict, Field


class WorkingScheduleBase(BaseModel):
    """Esquema base para una franja horaria laboral de un profesional."""
    day_of_week: int = Field(..., ge=0, le=6, description="0=Lunes ... 6=Domingo")
    start_time: time
    end_time: time


class WorkingScheduleCreate(WorkingScheduleBase):
    """Esquema para crear o actualizar un horario laboral."""
    pass


class WorkingScheduleRead(WorkingScheduleBase):
    """Esquema de respuesta para un horario laboral guardado en la BD."""
    id: int
    professional_id: int

    model_config = ConfigDict(from_attributes=True)


class ProfessionalBase(BaseModel):
    """Esquema base con los datos comunes de un profesional."""
    user_id: int
    specialty: str | None = None
    bio: str | None = None
    is_active: bool = True


class ProfessionalCreate(ProfessionalBase):
    """Esquema para dar de alta un nuevo profesional."""
    pass


class ProfessionalRead(ProfessionalBase):
    """Esquema de respuesta que incluye el ID del profesional y el nombre del usuario."""
    id: int
    full_name: str | None = None

    model_config = ConfigDict(from_attributes=True)