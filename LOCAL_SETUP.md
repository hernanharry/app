# CRM Asana - Instrucciones de Montaje Local

## Requisitos Previos

- **Node.js** >= 18 (recomendado v20+)
- **Python** >= 3.10
- **MongoDB** >= 6.0 (en ejecución en localhost:27017)
- **yarn** (instalador de paquetes para Node.js)
- **pip** (instalador de paquetes para Python)

---

## Estructura del Proyecto

```
/app/
├── backend/          # FastAPI backend (Python)
│   ├── server.py     # Servidor principal
│   ├── .env          # Variables de entorno backend
│   └── requirements.txt
├── frontend/         # React frontend
│   ├── src/          # Código fuente React
│   ├── public/       # Archivos estáticos
│   ├── package.json  # Dependencias Node.js
│   └── .env          # Variables de entorno frontend
└── LOCAL_SETUP.md    # Este archivo
```

---

## Paso 1: Clonar/Copiar los archivos

Copia las carpetas `backend/` y `frontend/` a tu máquina local.

---

## Paso 2: Configurar MongoDB

Asegúrate de tener MongoDB corriendo en tu máquina:

```bash
# macOS con Homebrew
brew services start mongodb-community

# Linux (Ubuntu/Debian)
sudo systemctl start mongod

# Docker
docker run -d -p 27017:27017 --name mongodb mongo:7
```

---

## Paso 3: Configurar el Backend

```bash
cd backend/
```

### 3.1 Crear entorno virtual (recomendado)

```bash
python3 -m venv venv
source venv/bin/activate  # Linux/macOS
# o en Windows: venv\Scripts\activate
```

### 3.2 Instalar dependencias

```bash
pip install -r requirements.txt
pip install emergentintegrations --extra-index-url https://d33sy5i8bnduwe.cloudfront.net/simple/
```

### 3.3 Configurar variables de entorno

Edita el archivo `backend/.env`:

```env
MONGO_URL="mongodb://localhost:27017"
DB_NAME="crm_asana_db"
CORS_ORIGINS="*"
JWT_SECRET="tu-clave-secreta-jwt-aqui-cambiala"
ADMIN_EMAIL="admin@crm.com"
ADMIN_PASSWORD="Admin@123"
EMERGENT_LLM_KEY="tu-clave-emergent-aqui"
FRONTEND_URL="http://localhost:3000"
```

> **Nota:** Para obtener la EMERGENT_LLM_KEY, ve a tu perfil en Emergent → Universal Key. Esta clave es necesaria para la funcionalidad de archivos adjuntos (object storage).

### 3.4 Ejecutar el backend

```bash
uvicorn server:app --host 0.0.0.0 --port 8001 --reload
```

El backend estará disponible en: `http://localhost:8001`

---

## Paso 4: Configurar el Frontend

```bash
cd frontend/
```

### 4.1 Instalar dependencias

```bash
yarn install
```

### 4.2 Configurar variables de entorno

Edita el archivo `frontend/.env`:

```env
REACT_APP_BACKEND_URL=http://localhost:8001
```

### 4.3 Ejecutar el frontend

```bash
yarn start
```

El frontend estará disponible en: `http://localhost:3000`

---

## Paso 5: Acceder a la aplicación

1. Abre tu navegador en `http://localhost:3000`
2. Inicia sesión con las credenciales de admin:
   - **Email:** admin@crm.com
   - **Password:** Admin@123

---

## Credenciales por defecto

| Cuenta | Email | Contraseña | Rol |
|--------|-------|------------|-----|
| Admin  | admin@crm.com | Admin@123 | admin |

---

## Funcionalidades Disponibles

- **Dashboard:** Estadísticas y gráficos del proyecto
- **Tablero Kanban:** Drag & drop para mover tareas entre estados
- **Vista Lista:** Tabla con todas las tareas del proyecto
- **Vista Timeline:** Tareas organizadas por fecha límite
- **Gestión de Proyectos:** Crear y seleccionar proyectos
- **Gestión de Tareas:** Crear, editar, eliminar con prioridades, etiquetas, fechas
- **Comentarios:** Sistema de comentarios en cada tarea
- **Archivos Adjuntos:** Subir archivos a las tareas (requiere EMERGENT_LLM_KEY)
- **Autenticación:** Login/Register con JWT y cookies httpOnly

---

## Solución de Problemas

### El backend no inicia
- Verifica que MongoDB esté corriendo: `mongosh --eval "db.stats()"`
- Verifica que el puerto 8001 no esté ocupado

### El frontend no inicia
- Verifica que Node.js >= 18 esté instalado: `node --version`
- Limpia la caché: `yarn cache clean && yarn install`

### Error de CORS
- Asegúrate que `FRONTEND_URL` en backend/.env apunte a `http://localhost:3000`
- Asegúrate que `REACT_APP_BACKEND_URL` en frontend/.env apunte a `http://localhost:8001`

### Los archivos adjuntos no funcionan
- Verifica que `EMERGENT_LLM_KEY` esté configurado correctamente en backend/.env
