from sqlalchemy import Column, Integer, String, Numeric, Boolean, Text

from app.db.base import Base


class Service(Base):
    __tablename__ = "services"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False, unique=True)  # Nombre único del servicio (ej: "Corte Clásico")
    description = Column(Text, nullable=True)                # Detalle opcional del servicio
    duration_minutes = Column(Integer, nullable=False)       # Duración en minutos (vital para calcular turnos libres)
    price = Column(Numeric(10, 2), nullable=False)           # Numeric evita errores de redondeo con plata (hasta 10 dígitos, 2 decimales)
    is_active = Column(Boolean, default=True, nullable=False)  # Para ocultar servicios que ya no se ofrecen sin romper turnos viejos