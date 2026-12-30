import json
from datetime import datetime
from zoneinfo import ZoneInfo
from fastapi import APIRouter, Depends, HTTPException, status
from google import genai
from google.genai import types
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.api.deps import get_db, get_current_user, get_current_admin
from app.core.config import settings
from app.models.appointment import Appointment
from app.models.professional import Professional
from app.models.service import Service
from app.models.user import User

router = APIRouter(prefix="/ai", tags=["AI"])


class ParseBookingRequest(BaseModel):
    prompt: str


class ParseBookingResponse(BaseModel):
    service_id: int | None = None
    professional_id: int | None = None
    target_date: str | None = None
    time_preference: str | None = None
    message: str


def _get_client() -> genai.Client:
    if not settings.GEMINI_API_KEY:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="GEMINI_API_KEY no está configurada en el servidor.",
        )
    return genai.Client(api_key=settings.GEMINI_API_KEY)


@router.post("/parse-booking", response_model=ParseBookingResponse)
def parse_booking_prompt(
    payload: ParseBookingRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Convierte una frase en lenguaje natural en filtros para reservar un turno."""
    services = db.query(Service).filter(Service.is_active == True).all()
    professionals = (
        db.query(Professional, User.full_name)
        .join(User, Professional.user_id == User.id)
        .filter(Professional.is_active == True)
        .all()
    )

    services_ctx = [
        {"id": s.id, "name": s.name, "duration_minutes": s.duration_minutes}
        for s in services
    ]
    profs_ctx = [
        {
            "id": p.id,
            "name": full_name,
            "specialty": p.specialty,
            "bio": p.bio,
        }
        for p, full_name in professionals
    ]

    today_str = datetime.now(ZoneInfo("America/Argentina/Buenos_Aires")).date().isoformat()
    prompt = f"""
Sos un asistente de reservas de turnos para una barbería. Hoy es {today_str} (hora de Argentina).
Servicios disponibles: {json.dumps(services_ctx, ensure_ascii=False)}
Profesionales disponibles: {json.dumps(profs_ctx, ensure_ascii=False)}

El usuario escribió: "{payload.prompt}"

Reglas para "message":
- Escribí una breve confirmación en español con tono cordial, profesional y neutro (no uses "che", "fijate" ni expresiones informales).
- Usá ortografía y tildes correctas.
- Mencioná el nombre exacto del servicio y el nombre y apellido del profesional junto con su especialidad (ej: "Lucas Gómez (Master Barber)").
- Aclará que autocompletaste el formulario (no digas "te agendé" ni "ya quedó reservado"), invitando al usuario a seleccionar el horario disponible y presionar "Confirmar Turno".

Devolvé ÚNICAMENTE un JSON válido con esta estructura exacta:
{{
  "service_id": number o null,
  "professional_id": number o null,
  "target_date": "YYYY-MM-DD" o null,
  "time_preference": "morning" | "afternoon" | "evening" | null,
  "message": "breve explicación en español de qué autocompletaste"
}}
"""

    try:
        client = _get_client()
        response = client.models.generate_content(
            model="gemini-3.5-flash-lite",
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
            ),
        )
        data = json.loads(response.text)
        return ParseBookingResponse(**data)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Error al interpretar la solicitud con IA: {str(e)}",
        )


@router.post("/admin-summary")
def generate_admin_summary(
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
):
    """Genera un resumen ejecutivo de la agenda de turnos (solo admin)."""
    appts = db.query(Appointment).order_by(Appointment.start_datetime.desc()).limit(200).all()
    services = {s.id: s.name for s in db.query(Service).all()}

    if not appts:
        return {"summary": "• Todavía no hay turnos registrados para analizar."}

    rows = [
        {
            "date": a.start_datetime.strftime("%Y-%m-%d %H:%M"),
            "status": a.status.value if hasattr(a.status, "value") else str(a.status),
            "service": services.get(a.service_id, f"ID {a.service_id}"),
        }
        for a in appts
    ]

    prompt = f"""
Sos un analista de negocios para un SaaS de turnos de barbería.
Analizá estos turnos (JSON): {json.dumps(rows, ensure_ascii=False)}

Devolvé un resumen ejecutivo ultra conciso en español rioplatense con ortografía y tildes correctas, usando exactamente 4 líneas.
Reglas obligatorias:
- No uses Markdown, asteriscos (**), negritas ni encabezados.
- Usá porcentajes numéricos con símbolo (ej: 100%, no "cien por ciento").
- Respetá los nombres y símbolos exactos de los servicios (ej: "Corte + Barba Premium", no "Corte mas Barba").
- Respetá exactamente estos 4 encabezados de línea:

• Horarios o días pico: ...
• Servicio más demandado: ...
• Cancelaciones: ...
• Recomendación: ...
"""

    try:
        client = _get_client()
        response = client.models.generate_content(
            model="gemini-3.5-flash-lite",
            contents=prompt,
        )
        clean_summary = response.text.replace("**", "").strip()
        return {"summary": clean_summary}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Error al generar el resumen con IA: {str(e)}",
        )