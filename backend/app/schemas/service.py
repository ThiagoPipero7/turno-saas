from decimal import Decimal
from pydantic import BaseModel, ConfigDict, Field


class ServiceBase(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    description: str | None = None
    duration_minutes: int = Field(..., gt=0)
    price: Decimal = Field(..., ge=0)
    is_active: bool = True


class ServiceCreate(ServiceBase):
    pass


class ServiceUpdate(BaseModel):
    name: str | None = Field(None, min_length=2, max_length=100)
    description: str | None = None
    duration_minutes: int | None = Field(None, gt=0)
    price: Decimal | None = Field(None, ge=0)
    is_active: bool | None = None


class ServiceRead(ServiceBase):
    id: int

    model_config = ConfigDict(from_attributes=True)