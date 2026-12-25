from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_db, get_current_admin
from app.models.professional import Professional, WorkingSchedule
from app.models.service import Service
from app.models.user import User
from app.schemas.professional import (
    ProfessionalCreate,
    ProfessionalRead,
    WorkingScheduleCreate,
    WorkingScheduleRead,
)

router = APIRouter(prefix="/professionals", tags=["Professionals"])


@router.get("/", response_model=list[ProfessionalRead])
def list_professionals(skip: int = 0, limit: int = 50, db: Session = Depends(get_db)):
    """Lista los profesionales activos (público)."""
    return (
        db.query(Professional)
        .filter(Professional.is_active == True)
        .offset(skip)
        .limit(limit)
        .all()
    )


@router.post("/", response_model=ProfessionalRead, status_code=status.HTTP_201_CREATED)
def create_professional(
    prof_in: ProfessionalCreate,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
):
    """Da de alta un profesional asociado a un usuario existente (solo admin)."""
    user = db.query(User).filter(User.id == prof_in.user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Usuario no encontrado",
        )

    existing = (
        db.query(Professional)
        .filter(Professional.user_id == prof_in.user_id)
        .first()
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Ese usuario ya está registrado como profesional",
        )

    prof = Professional(**prof_in.model_dump())
    db.add(prof)
    db.commit()
    db.refresh(prof)
    return prof


@router.post(
    "/{professional_id}/schedules",
    response_model=WorkingScheduleRead,
    status_code=status.HTTP_201_CREATED,
)
def add_working_schedule(
    professional_id: int,
    schedule_in: WorkingScheduleCreate,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
):
    """Agrega un horario de atención a un profesional (solo admin)."""
    prof = db.query(Professional).filter(Professional.id == professional_id).first()
    if not prof:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Profesional no encontrado",
        )
    if schedule_in.start_time >= schedule_in.end_time:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="La hora de inicio debe ser menor a la hora de fin",
        )

    schedule = WorkingSchedule(
        professional_id=professional_id,
        **schedule_in.model_dump(),
    )
    db.add(schedule)
    db.commit()
    db.refresh(schedule)
    return schedule


@router.get("/{professional_id}/schedules", response_model=list[WorkingScheduleRead])
def list_working_schedules(professional_id: int, db: Session = Depends(get_db)):
    """Lista los horarios de atención de un profesional."""
    return (
        db.query(WorkingSchedule)
        .filter(WorkingSchedule.professional_id == professional_id)
        .all()
    )


@router.post("/{professional_id}/services/{service_id}", status_code=status.HTTP_200_OK)
def assign_service_to_professional(
    professional_id: int,
    service_id: int,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
):
    """Asocia un servicio existente a un profesional (solo admin)."""
    prof = db.query(Professional).filter(Professional.id == professional_id).first()
    if not prof:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Profesional no encontrado",
        )
    service = db.query(Service).filter(Service.id == service_id).first()
    if not service:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Servicio no encontrado",
        )

    if service not in prof.services:
        prof.services.append(service)
        db.commit()

    return {"message": f"Servicio '{service.name}' asignado correctamente"}