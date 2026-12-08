import json
import uuid
from datetime import datetime, timezone
from middleware.auth_context import AuthError, build_response, get_tenant_context
from repositories.dynamodb_repo import put_tenant_item, query_by_prefix


def create_client(event, context):
    """POST /clients - Registra un nuevo cliente final para el negocio."""
    try:
        auth = get_tenant_context(event)
        body = json.loads(event.get("body") or "{}")

        full_name = body.get("fullName", "").strip()
        phone = body.get("phone", "").strip()
        identification = body.get("identification", "").strip()
        email = body.get("email", "").strip().lower()
        notes = body.get("notes", "").strip()

        if not full_name or not phone:
            return build_response(400, {"error": "Los campos 'fullName' y 'phone' son obligatorios."})

        client_id = str(uuid.uuid4())
        now_iso = datetime.now(timezone.utc).isoformat()

        item = put_tenant_item(
            tenant_id=auth["tenant_id"],
            sk=f"CLIENT#{client_id}",
            data={
                "clientId": client_id,
                "fullName": full_name,
                "phone": phone,
                "identification": identification,
                "email": email,
                "notes": notes,
                "status": "ACTIVE",
                "createdBy": auth["user_id"],
                "createdAt": now_iso,
            },
        )

        return build_response(201, {"message": "Cliente registrado.", "client": item})

    except AuthError as err:
        return build_response(err.status_code, {"error": err.message})
    except Exception as exc:
        return build_response(500, {"error": f"Error interno: {str(exc)}"})


def list_clients(event, context):
    """GET /clients - Lista todos los clientes del negocio autenticado."""
    try:
        auth = get_tenant_context(event)
        clients = query_by_prefix(tenant_id=auth["tenant_id"], sk_prefix="CLIENT#")
        return build_response(200, {"count": len(clients), "clients": clients})

    except AuthError as err:
        return build_response(err.status_code, {"error": err.message})
    except Exception as exc:
        return build_response(500, {"error": f"Error interno: {str(exc)}"})