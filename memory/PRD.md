# CRM Asana - PRD (Product Requirements Document)

## Problem Statement
"Quiero un CRM parecido o igual a Asana" - CRM/Gestor de proyectos estilo Asana con gestión completa de tareas, múltiples vistas, colaboración en equipo.

## Architecture
- **Frontend:** React 19 + Tailwind CSS + Shadcn/UI + React Beautiful DnD
- **Backend:** FastAPI (Python) con JWT auth (httpOnly cookies)
- **Database:** MongoDB (Motor async driver)
- **Storage:** Emergent Object Storage (archivos adjuntos)
- **Fonts:** Outfit (headings) + Figtree (body)
- **Icons:** Phosphor Icons (duotone)

## User Personas
1. **Admin/Project Manager:** Crea proyectos, asigna tareas, revisa dashboard
2. **Team Member:** Gestiona sus tareas asignadas, comenta, sube archivos

## Core Requirements
- Autenticación JWT con cookies httpOnly
- Gestión de proyectos (CRUD, colores, miembros)
- Gestión de tareas (CRUD, estados, prioridades, tags, fechas, asignaciones)
- Vista Dashboard con estadísticas y gráficos (Recharts)
- Vista Kanban con drag & drop
- Vista Lista con tabla
- Vista Timeline por fecha
- Sistema de comentarios por tarea
- Archivos adjuntos con object storage

## What's Been Implemented (April 15, 2026)
- [x] Auth system (Login/Register/Logout) con JWT
- [x] Admin seeding automático
- [x] Dashboard con 4 stat cards y 2 charts (bar + pie)
- [x] Kanban board con 4 columnas y drag & drop
- [x] Lista de tareas con tabla
- [x] Timeline view por fecha
- [x] Sidebar con navegación y gestión de proyectos
- [x] Modal de tarea completo (crear/editar/eliminar)
- [x] Sistema de comentarios
- [x] Archivos adjuntos con Emergent Object Storage
- [x] Filtrado por proyecto
- [x] Tags/etiquetas en tareas
- [x] User profile popover

## Test Results
- Backend: 100% (19/19 tests passed)
- Frontend: 95% (minor DnD warnings only)

## Prioritized Backlog
### P0 (Critical) - Done
- Auth, CRUD tasks/projects, multiple views

### P1 (High)
- Buscar/filtrar tareas por texto
- Ordenar tareas por prioridad/fecha
- Notificaciones en tiempo real
- Responsive mobile sidebar

### P2 (Medium)
- Subtareas anidadas
- Vistas personalizadas guardadas
- Exportar datos a CSV/PDF
- Roles y permisos granulares
- Actividad/historial de cambios

### P3 (Low)
- Integraciones externas (email, calendar)
- Modo oscuro
- Plantillas de proyecto
- Automatizaciones (triggers)
