import json
import uuid
from datetime import datetime, timezone
from decimal import Decimal
from botocore.exceptions import ClientError
from middleware.auth_context import AuthError, build_response, get_tenant_context
from repositories.dynamodb_repo import put_tenant_item, query_by_prefix, update_item_status

VALID_STATUSES = {"PROGRAMADA", "COMPLETADA", "CANCELADA"}


def _times_overlap(start_a: str, end_a: str, start_b: str, end_b: str) -> bool:
    """Evalúa si dos rangos horarios HH:MM se solapan."""
    return start_a < end_b and end_a > start_b


def create_appointment(event, context):
    """POST /appointments - Agenda una cita validando disponibilidad."""
    try:
        auth = get_tenant_context(event)
        body = json.loads(event.get("body") or "{}")

        client_id = body.get("clientId", "").strip()
        client_name = body.get("clientName", "").strip()
        service = body.get("service", "").strip()
        date_str = body.get("date", "").strip()          # Formato YYYY-MM-DD
        start_time = body.get("startTime", "").strip()  # Formato HH:MM (24h)
        end_time = body.get("endTime", "").strip()      # Formato HH:MM (24h)
        staff_id = body.get("staffId", auth["user_id"]).strip()
        price = Decimal(str(body.get("price", 0)))

        if not all([client_id, service, date_str, start_time, end_time]):
            return build_response(
                400,
                {"error": "Campos obligatorios: clientId, service, date, startTime, endTime."},
            )

        if start_time >= end_time:
            return build_response(400, {"error": "La hora de fin debe ser mayor a la hora de inicio."})

        # Verificar conflictos de horario en la misma fecha para el mismo especialista
        existing_appts = query_by_prefix(
            tenant_id=auth["tenant_id"], sk_prefix=f"APPT#{date_str}#"
        )
        for appt in existing_appts:
            if (
                appt.get("staffId") == staff_id
                and appt.get("status") != "CANCELADA"
                and _times_overlap(start_time, end_time, appt["startTime"], appt["endTime"])
            ):
                return build_response(
                    409,
                    {
                        "error": f"Conflicto de horario: ya existe una cita entre {appt['startTime']} y {appt['endTime']}."
                    },
                )

        appt_id = str(uuid.uuid4())
        now_iso = datetime.now(timezone.utc).isoformat()
        sk = f"APPT#{date_str}#{start_time}#{appt_id}"

        item = put_tenant_item(
            tenant_id=auth["tenant_id"],
            sk=sk,
            data={
                "appointmentId": appt_id,
                "sk": sk,
                "clientId": client_id,
                "clientName": client_name,
                "staffId": staff_id,
                "service": service,
                "date": date_str,
                "startTime": start_time,
                "endTime": end_time,
                "price": price,
                "status": "PROGRAMADA",
                "createdAt": now_iso,
            },
        )

        return build_response(201, {"message": "Cita agendada correctamente.", "appointment": item})

    except AuthError as err:
        return build_response(err.status_code, {"error": err.message})
    except Exception as exc:
        return build_response(500, {"error": f"Error interno: {str(exc)}"})


def list_appointments(event, context):
    """
    GET /appointments?date=YYYY-MM-DD (o ?month=YYYY-MM)
    Lista citas filtradas por día, mes o todas las del negocio.
    """
    try:
        auth = get_tenant_context(event)
        params = event.get("queryStringParameters") or {}
        date_filter = params.get("date")
        month_filter = params.get("month")

        if date_filter:
            prefix = f"APPT#{date_filter}#"
        elif month_filter:
            prefix = f"APPT#{month_filter}"
        else:
            prefix = "APPT#"

        items = query_by_prefix(tenant_id=auth["tenant_id"], sk_prefix=prefix)
        return build_response(200, {"count": len(items), "appointments": items})

    except AuthError as err:
        return build_response(err.status_code, {"error": err.message})
    except Exception as exc:
        return build_response(500, {"error": f"Error interno: {str(exc)}"})


def update_appointment_status(event, context):
    """PATCH /appointments/status - Cambia el estado de una cita."""
    try:
        auth = get_tenant_context(event)
        body = json.loads(event.get("body") or "{}")

        sk = body.get("sk", "").strip()
        new_status = body.get("status", "").strip().upper()

        if not sk.startswith("APPT#") or new_status not in VALID_STATUSES:
            return build_response(
                400,
                {"error": f"Datos inválidos. Estados permitidos: {list(VALID_STATUSES)}."},
            )

        now_iso = datetime.now(timezone.utc).isoformat()
        updated = update_item_status(auth["tenant_id"], sk, new_status, now_iso)
        return build_response(200, {"message": "Estado actualizado.", "appointment": updated})

    except AuthError as err:
        return build_response(err.status_code, {"error": err.message})
    except ClientError as exc:
        if exc.response["Error"]["Code"] == "ConditionalCheckFailedException":
            return build_response(404, {"error": "La cita no existe en este negocio."})
        return build_response(500, {"error": exc.response["Error"]["Message"]})
    except Exception as exc:
        return build_response(500, {"error": f"Error interno: {str(exc)}"})