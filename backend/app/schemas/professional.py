from datetime import time
from pydantic import BaseModel, ConfigDict, Field


class WorkingScheduleBase(BaseModel):
    day_of_week: int = Field(..., ge=0, le=6, description="0=Lunes ... 6=Domingo")
    start_time: time
    end_time: time


class WorkingScheduleCreate(WorkingScheduleBase):
    pass


class WorkingScheduleRead(WorkingScheduleBase):
    id: int
    professional_id: int

    model_config = ConfigDict(from_attributes=True)


class ProfessionalBase(BaseModel):
    user_id: int
    specialty: str | None = None
    bio: str | None = None
    is_active: bool = True


class ProfessionalCreate(ProfessionalBase):
    pass


class ProfessionalRead(ProfessionalBase):
    id: int

    model_config = ConfigDict(from_attributes=True)