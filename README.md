# AgendaSaaS Cloud · Plataforma Multi-Tenant B2B (AWS Serverless)

Aplicación web SaaS B2B multi-tenant para la gestión operativa de citas, directorio de clientes, facturación interna con exportación de comprobantes en PDF y control de equipos por roles (RBAC), construida bajo una arquitectura **100% Serverless y orientada a eventos** sobre AWS (`us-east-2`).

---

## Arquitectura Cloud

Toda la infraestructura está definida como código (**Terraform**) y organizada en cinco capas desacopladas:

* **Entrega Global y Frontend:** **Amazon S3** (bucket privado) distribuido mediante **Amazon CloudFront** con **Origin Access Control (OAC)**, certificado SSL/HTTPS gratuito y cabeceras de seguridad administradas (`SecurityHeadersPolicy`).
* **Identidad y Control de Acceso (IAM / RBAC):** **Amazon Cognito (User Pools)** con atributos personalizados (`custom:tenant_id` y `custom:role`) protegidos contra modificación desde el cliente, flujo de invitación de colaboradores (`AdminCreateUser`) y cambio obligatorio de contraseña temporal en el primer acceso (`NEW_PASSWORD_REQUIRED`).
* **Onboarding Automatizado:** **AWS Lambda (Post-Confirmation Trigger)** que aprovisiona dinámicamente un nuevo inquilino (`tenant_id` UUID), registra su espacio de trabajo en base de datos y asigna el rol `ADMIN` al fundador tras confirmar su correo.
* **Cómputo y API:** **Amazon API Gateway (HTTP API v2)** acoplado a un **Cognito JWT Authorizer** que valida tokens criptográficamente antes de invocar las funciones **AWS Lambda (Python 3.12)**.
* **Persistencia y Observabilidad:** **Amazon DynamoDB** implementado bajo el patrón **Single-Table Design** (`PK` / `SK` + `GSI1`), **Amazon CloudWatch** con retención de logs a 7 días y alarmas conectadas a **Amazon SNS** para alertas críticas por correo electrónico.

---

## Modelo de Seguridad Multi-Tenant

1. **Aislamiento Criptográfico por Tenant:** Ningún endpoint confía en identificadores enviados en el cuerpo (`body`) o parámetros URL para determinar la organización. El middleware (`auth_context.py`) extrae `tenant_id` y `role` exclusivamente desde los claims verificados del **JWT** inyectado por API Gateway.
2. **Control de Acceso Basado en Roles (RBAC):**
   * **`ADMIN`:** Acceso total a métricas financieras, agenda, directorio de clientes, facturación PDF y aprovisionamiento de colaboradores (`POST /staff/invite`).
   * **`STAFF`:** Acceso operativo a agenda, clientes y facturación dentro de su empresa, con bloqueo de gestión de usuarios.
3. **Principio de Mínimo Privilegio (IAM):** Roles independientes para el trigger de autenticación y las funciones de negocio, restringidos a recursos específicos de DynamoDB y Cognito.

---

## Diseño de Base de Datos (DynamoDB Single-Table)

| Entidad | Partition Key (`PK`) | Sort Key (`SK`) | Descripción |
| :--- | :--- | :--- | :--- |
| **Empresa (Tenant)** | `TENANT#<tenant_id>` | `METADATA` | Configuración, plan y estado del negocio |
| **Usuario / Equipo** | `TENANT#<tenant_id>` | `USER#<user_id>` | Administradores y empleados asociados al tenant |
| **Cliente Final** | `TENANT#<tenant_id>` | `CLIENT#<client_id>` | Directorio de clientes atendidos por el negocio |
| **Cita / Reserva** | `TENANT#<tenant_id>` | `APPT#<YYYY-MM-DD>#<HH:MM>#<id>` | Agenda ordenada cronológicamente con detección de cruces horarios |
| **Comprobante** | `TENANT#<tenant_id>` | `INVOICE#<YYYY-MM-DD>#<id>` | Registro de cobros, cálculo de IVA y estados de liquidación |

---

## Estructura del Monorepo

```text
saas-multitenant-platform/
├── .github/
│   └── workflows/
│       ├── ci-quality.yml           # Validación de Terraform, Python y build React
│       ├── cd-frontend.yml          # Despliegue automático a S3 + invalidación CloudFront
│       └── cd-backend.yml           # Empaquetado y actualización continua de Lambdas
├── infra/                           # Infraestructura como Código (Terraform)
│   ├── providers.tf                 # Proveedores AWS, Archive y Random
│   ├── variables.tf                 # Parámetros de región, entorno y correo de alertas
│   ├── dynamodb.tf                  # Tabla principal Single-Table + GSI1 + TTL
│   ├── cognito.tf                   # User Pool, App Client y trigger de registro
│   ├── iam.tf                       # Roles y políticas de mínimo privilegio
│   ├── lambda_auth.tf               # Empaquetado automático y Post-Confirmation Trigger
│   ├── api_gateway.tf               # HTTP API v2, JWT Authorizer y rutas protegidas
│   ├── frontend_cdn.tf              # Bucket S3 privado + CloudFront OAC + SPA routing
│   ├── observability.tf             # Log Groups (7 días), Topic SNS y Alarmas CloudWatch
│   └── outputs.tf                   # URLs e IDs exportados
├── backend/
│   └── src/
│       ├── triggers/                # Disparadores internos de Cognito
│       ├── middleware/              # Extracción segura de contexto JWT, RBAC y CORS
│       ├── repositories/            # Capa de acceso a datos en DynamoDB
│       └── handlers/                # Controladores (Staff, Clientes, Citas, Facturación)
└── frontend/                        # SPA en React + Vite + Tailwind CSS
    ├── .env.example                 # Plantilla de variables de entorno
    └── src/
        ├── services/                # SDK Cognito, cliente HTTP con JWT y generador PDF (jsPDF)
        └── components/              # Vistas de Autenticación, Agenda, Clientes, Facturas y Equipo
```

---

## Despliegue y Operación

### 1. Infraestructura en AWS (`infra/`)

```bash
cd infra
terraform init
terraform validate
terraform apply
```

### 2. Desarrollo Local del Frontend (`frontend/`)

Copia `.env.example` a `.env.local` con los valores exportados por Terraform (`api_base_url`, `cognito_user_pool_id`, `cognito_client_id`):

```bash
cd frontend
npm install
npm run dev
```

### 3. Pipelines CI/CD (GitHub Actions)

Para habilitar el despliegue automático en cada `push` a `main`, configura los siguientes secretos en **Settings → Secrets and variables → Actions**:

* `AWS_ACCESS_KEY_ID` y `AWS_SECRET_ACCESS_KEY`
* `VITE_API_URL`, `VITE_USER_POOL_ID` y `VITE_CLIENT_ID`
* `FRONTEND_BUCKET_NAME` y `CLOUDFRONT_DISTRIBUTION_ID`

---

## Endpoints de la API (`HTTP API v2`)

Todas las rutas requieren la cabecera `Authorization: Bearer <IdToken>`:

* `POST /staff/invite` — Invita a un colaborador (`STAFF`) bajo el mismo `tenant_id` (Solo `ADMIN`).
* `POST /clients` | `GET /clients` — Registro y consulta de clientes del negocio.
* `POST /appointments` | `GET /appointments` — Agendamiento con validación de solapamiento horario y filtrado por `?date=YYYY-MM-DD` o `?month=YYYY-MM`.
* `PATCH /appointments/status` — Actualización de estado (`PROGRAMADA`, `COMPLETADA`, `CANCELADA`).
* `POST /invoices` | `GET /invoices` — Emisión y listado de comprobantes internos con cálculo de IVA.
* `PATCH /invoices/pay` — Registro de pago o anulación (`PAGADO`, `ANULADO`).
```