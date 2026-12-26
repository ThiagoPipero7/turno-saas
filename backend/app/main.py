import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# Importamos la configuración centralizada (.env) y los cinco routers de la API
from app.core.config import settings
from app.api.v1.auth import router as auth_router
from app.api.v1.services import router as services_router
from app.api.v1.professionals import router as professionals_router
from app.api.v1.appointments import router as appointments_router
from app.api.v1.ai import router as ai_router

# Instanciamos la aplicación FastAPI con el nombre del proyecto y versión
app = FastAPI(title=settings.PROJECT_NAME, version="0.1.0")

# Leemos los orígenes permitidos desde la variable de entorno CORS_ORIGINS
# (en producción en Render configurá: https://tu-app.vercel.app)
# Si no está definida, permite localhost:5173 para desarrollo local con Vite
cors_origins_env = os.getenv("CORS_ORIGINS", "http://localhost:5173")
allowed_origins = [
    origin.strip().rstrip("/")
    for origin in cors_origins_env.split(",")
    if origin.strip()
]

# Configuramos CORS antes de registrar las rutas para permitir llamadas
# desde el frontend (local o desplegado en Vercel)
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Registramos cada módulo bajo el prefijo /api/v1
app.include_router(auth_router, prefix="/api/v1")
app.include_router(services_router, prefix="/api/v1")
app.include_router(professionals_router, prefix="/api/v1")
app.include_router(appointments_router, prefix="/api/v1")
app.include_router(ai_router, prefix="/api/v1")


# Endpoint simple para verificar que la API esté levantada (útil para health checks en Render)
@app.get("/health", tags=["Health"])
def health_check():
    return {"status": "ok", "service": settings.PROJECT_NAME}