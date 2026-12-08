import json
from decimal import Decimal


class DecimalEncoder(json.JSONEncoder):
    """Convierte tipos Decimal de DynamoDB a int o float para JSON."""

    def default(self, obj):
        if isinstance(obj, Decimal):
            return int(obj) if obj % 1 == 0 else float(obj)
        return super().default(obj)


class AuthError(Exception):
    """Excepción controlada para errores de autenticación o permisos."""

    def __init__(self, message: str, status_code: int = 403):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


def get_tenant_context(event: dict) -> dict:
    """
    Extrae de forma segura tenant_id, user_id, email y role desde
    el contexto JWT verificado por API Gateway (HTTP API v2).
    """
    request_context = event.get("requestContext", {})
    authorizer = request_context.get("authorizer", {})
    jwt_data = authorizer.get("jwt", {})
    claims = jwt_data.get("claims", {})

    tenant_id = claims.get("custom:tenant_id")
    role = claims.get("custom:role")
    user_id = claims.get("sub")
    email = claims.get("email")

    if not tenant_id or not user_id:
        raise AuthError("Token inválido: el usuario no pertenece a ningún tenant activo.", 401)

    return {
        "tenant_id": tenant_id,
        "user_id": user_id,
        "email": email,
        "role": role or "STAFF",
    }


def require_admin(context_data: dict) -> None:
    """Verifica que el usuario autenticado tenga rol de administrador."""
    if context_data.get("role") != "ADMIN":
        raise AuthError("Acceso denegado: se requieren permisos de ADMIN.", 403)


def build_response(status_code: int, body: dict) -> dict:
    """Estandariza las respuestas JSON con cabeceras CORS."""
    return {
        "statusCode": status_code,
        "headers": {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Headers": "Content-Type,Authorization",
            "Access-Control-Allow-Methods": "GET,POST,PATCH,PUT,DELETE,OPTIONS",
        },
        "body": json.dumps(body, ensure_ascii=False, cls=DecimalEncoder),
    }