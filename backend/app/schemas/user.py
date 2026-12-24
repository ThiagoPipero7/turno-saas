from datetime import datetime
from pydantic import BaseModel, EmailStr, ConfigDict

from app.models.user import UserRole


# Datos necesarios para registrar un nuevo usuario
class UserCreate(BaseModel):
    full_name: str
    email: EmailStr
    password: str
    phone: str | None = None


# Datos que devolvemos en la API (nunca incluimos hashed_password)
class UserRead(BaseModel):
    id: int
    full_name: str
    email: EmailStr
    phone: str | None = None
    role: UserRole
    is_active: bool
    created_at: datetime

    # Permite construir el schema directamente desde un objeto SQLAlchemy
    model_config = ConfigDict(from_attributes=True)


# Respuesta del endpoint de login
class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"