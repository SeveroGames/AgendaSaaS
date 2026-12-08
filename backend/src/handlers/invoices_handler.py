import json
import uuid
from datetime import datetime, timezone
from decimal import Decimal, ROUND_HALF_UP
from botocore.exceptions import ClientError
from middleware.auth_context import AuthError, build_response, get_tenant_context
from repositories.dynamodb_repo import put_tenant_item, query_by_prefix, update_item_status


def create_invoice(event, context):
    """POST /invoices - Genera un comprobante de cobro interno."""
    try:
        auth = get_tenant_context(event)
        body = json.loads(event.get("body") or "{}")

        client_id = body.get("clientId", "").strip()
        client_name = body.get("clientName", "").strip()
        concept = body.get("concept", "").strip()
        subtotal = Decimal(str(body.get("subtotal", 0)))
        tax_rate = Decimal(str(body.get("taxRate", 0)))  # Ej: 0.15 para 15% IVA o 0

        if not client_id or not concept or subtotal <= 0:
            return build_response(
                400, {"error": "Campos obligatorios: clientId, concept y subtotal > 0."}
            )

        tax_amount = (subtotal * tax_rate).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        total = (subtotal + tax_amount).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)

        invoice_id = str(uuid.uuid4())
        now_iso = datetime.now(timezone.utc).isoformat()
        date_prefix = now_iso[:10]
        sk = f"INVOICE#{date_prefix}#{invoice_id}"

        item = put_tenant_item(
            tenant_id=auth["tenant_id"],
            sk=sk,
            data={
                "invoiceId": invoice_id,
                "sk": sk,
                "clientId": client_id,
                "clientName": client_name,
                "concept": concept,
                "subtotal": subtotal,
                "taxRate": tax_rate,
                "taxAmount": tax_amount,
                "total": total,
                "status": "PENDIENTE",
                "issuedBy": auth["user_id"],
                "createdAt": now_iso,
            },
        )

        return build_response(201, {"message": "Comprobante generado.", "invoice": item})

    except AuthError as err:
        return build_response(err.status_code, {"error": err.message})
    except Exception as exc:
        return build_response(500, {"error": f"Error interno: {str(exc)}"})


def list_invoices(event, context):
    """GET /invoices - Lista todos los comprobantes del negocio."""
    try:
        auth = get_tenant_context(event)
        items = query_by_prefix(tenant_id=auth["tenant_id"], sk_prefix="INVOICE#")
        return build_response(200, {"count": len(items), "invoices": items})

    except AuthError as err:
        return build_response(err.status_code, {"error": err.message})
    except Exception as exc:
        return build_response(500, {"error": f"Error interno: {str(exc)}"})


def mark_invoice_paid(event, context):
    """PATCH /invoices/pay - Registra el pago o anulación de un comprobante."""
    try:
        auth = get_tenant_context(event)
        body = json.loads(event.get("body") or "{}")

        sk = body.get("sk", "").strip()
        new_status = body.get("status", "PAGADO").strip().upper()

        if not sk.startswith("INVOICE#") or new_status not in {"PAGADO", "ANULADO"}:
            return build_response(400, {"error": "SK inválido o estado no permitido (PAGADO | ANULADO)."})

        now_iso = datetime.now(timezone.utc).isoformat()
        updated = update_item_status(auth["tenant_id"], sk, new_status, now_iso)
        return build_response(200, {"message": f"Comprobante marcado como {new_status}.", "invoice": updated})

    except AuthError as err:
        return build_response(err.status_code, {"error": err.message})
    except ClientError as exc:
        if exc.response["Error"]["Code"] == "ConditionalCheckFailedException":
            return build_response(404, {"error": "El comprobante no existe en este negocio."})
        return build_response(500, {"error": exc.response["Error"]["Message"]})
    except Exception as exc:
        return build_response(500, {"error": f"Error interno: {str(exc)}"})