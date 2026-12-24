import enum
from sqlalchemy import Column, Integer, String, Boolean, Enum, DateTime
from sqlalchemy.sql import func

from app.db.base import Base


# Definimos los roles permitidos usando Enum para evitar valores inválidos en la BD
class UserRole(str, enum.Enum):
    ADMIN = "admin"                # Dueño/administrador: gestiona todo el negocio
    PROFESSIONAL = "professional"  # Quien atiende los turnos (ej: médico, barbero)
    CLIENT = "client"              # Cliente final que reserva turnos


class User(Base):
    __tablename__ = "users"  # Nombre real de la tabla en PostgreSQL

    id = Column(Integer, primary_key=True, index=True)  # Clave primaria autoincremental
    full_name = Column(String(120), nullable=False)     # Nombre y apellido obligatorio
    email = Column(
        String(255),
        unique=True,    # No se pueden repetir correos
        index=True,     # Índice para que el login/búsqueda por email sea rápido
        nullable=False,
    )
    hashed_password = Column(String(255), nullable=False)  # Contraseña encriptada (nunca texto plano)
    phone = Column(String(30), nullable=True)              # Teléfono opcional (ej: para WhatsApp/contacto)
    role = Column(
        Enum(UserRole),
        default=UserRole.CLIENT,  # Por defecto, cualquiera que se registra es cliente
        nullable=False,
    )
    is_active = Column(Boolean, default=True, nullable=False)  # Permite "desactivar" sin borrar datos (soft delete)
    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),  # PostgreSQL asigna la fecha/hora actual automáticamente
    )