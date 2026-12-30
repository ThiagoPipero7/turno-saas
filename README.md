# Turnos SaaS — Plataforma de Reservas con IA

Aplicación web full-stack para gestión y reserva de turnos en barberías, con asistente de lenguaje natural y resumen ejecutivo impulsado por **Google Gemini AI**.

**Demo en vivo:** [https://turno-saas-five.vercel.app](https://turno-saas-five.vercel.app)

---

## Características principales

- **Asistente rápido con IA (`/ai/parse-booking`):** interpreta pedidos en lenguaje natural (por ejemplo, *"Quiero un corte con Lucas mañana a las 16"*) para autocompletar servicio, profesional, fecha (con zona horaria de Argentina) y horario sugerido, requiriendo confirmación manual del cliente.
- **Disponibilidad en tiempo real:** valida horarios laborales y bloquea automáticamente los turnos ya ocupados para evitar reservas duplicadas.
- **Panel de Administración:** gestión completa (ABM) de servicios, profesionales, asignación de servicios, franjas horarias laborales y listado de turnos con nombre real del cliente y enlace directo a **WhatsApp**.
- **Resumen ejecutivo con IA (`/ai/admin-summary`):** analiza la agenda registrada en PostgreSQL y genera un informe conciso con horarios pico, servicio más demandado, tasa de cancelaciones y una recomendación accionable.
- **Autenticación y roles:** JWT con control de acceso diferenciado (`ADMIN` / `USER`).

---

## Stack tecnológico

- **Frontend:** React, Vite, React Router — desplegado en **Vercel** (con fallback SPA vía `vercel.json`).
- **Backend:** FastAPI, SQLAlchemy, Pydantic, JWT — desplegado en **Render**.
- **Base de datos:** PostgreSQL (Render).
- **Inteligencia Artificial:** Google Gemini API (`google-genai`, modelo `gemini-3.5-flash-lite`).

---

## Capturas de pantalla

### Reserva de turnos y Asistente con IA
![Asistente IA autocompletando el formulario](docs/01-asistente-ia.png)
![Turno confirmado en la vista del cliente](docs/02-turno-confirmado.png)

### Panel de Administración
![Gestión de servicios](docs/03-admin-servicios.png)
![Gestión de profesionales, servicios asignados y horarios](docs/04-admin-profesionales.png)
![Resumen ejecutivo con IA y listado de turnos](docs/05-admin-resumen-ia.png)

---

## Variables de entorno

### Backend (`backend/.env`)

```env
DATABASE_URL=postgresql://usuario:password@host:puerto/base_de_datos
SECRET_KEY=tu_secret_key_segura
GEMINI_API_KEY=tu_api_key_de_gemini
CORS_ORIGINS=[https://turno-saas-five.vercel.app](https://turno-saas-five.vercel.app)
```

### Frontend (`frontend/.env`)

```env
VITE_API_URL=[https://turno-saas-api.onrender.com/api/v1](https://turno-saas-api.onrender.com/api/v1)
```

---

## Ejecución local

### Backend

```bash
cd backend
python -m venv venv
# Windows:
venv\Scripts\activate
# Linux/Mac:
source venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

---

## Despliegue

- **Backend en Render:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT` con `CORS_ORIGINS` restringido al dominio del frontend.
- **Frontend en Vercel:** build estándar de Vite con `vercel.json` para soportar recargas en rutas de React Router (`/admin`, etc.).