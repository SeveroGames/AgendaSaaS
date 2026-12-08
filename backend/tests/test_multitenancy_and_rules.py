import json
from handlers.clients_handler import create_client, list_clients
from handlers.appointments_handler import create_appointment
from handlers.staff_handler import invite_staff


def make_jwt_event(tenant_id: str, role: str = "ADMIN", user_id: str = "user-1", body: dict = None):
    """Simula un evento HTTP API v2 con claims JWT validados por API Gateway."""
    return {
        "requestContext": {
            "authorizer": {
                "jwt": {
                    "claims": {
                        "sub": user_id,
                        "email": f"{user_id}@empresa.com",
                        "custom:tenant_id": tenant_id,
                        "custom:role": role,
                    }
                }
            }
        },
        "body": json.dumps(body) if body else None,
    }


def test_strict_tenant_isolation(aws_mock_env):
    """Verifica que Tenant B nunca pueda ver los clientes registrados por Tenant A."""
    # Tenant A crea un cliente
    event_a = make_jwt_event(
        tenant_id="tenant-alpha",
        body={"fullName": "Cliente Exclusivo Alpha", "phone": "0991111111"},
    )
    res_create = create_client(event_a, None)
    assert res_create["statusCode"] == 201

    # Tenant B consulta sus clientes -> debe recibir lista vacía (0)
    event_b = make_jwt_event(tenant_id="tenant-beta")
    res_list_b = list_clients(event_b, None)
    data_b = json.loads(res_list_b["body"])

    assert res_list_b["statusCode"] == 200
    assert data_b["count"] == 0
    assert data_b["clients"] == []


def test_appointment_overlap_rejection(aws_mock_env):
    """Verifica que se rechace con 409 Conflict una cita solapada en el mismo horario."""
    base_claims = {"tenant_id": "tenant-alpha", "user_id": "doctor-1"}

    # 1. Primera cita de 10:00 a 11:00 -> 201 Created
    ev1 = make_jwt_event(
        **base_claims,
        body={
            "clientId": "cli-1",
            "clientName": "Juan Pérez",
            "service": "Consulta",
            "date": "2026-12-15",
            "startTime": "10:00",
            "endTime": "11:00",
            "price": 30,
        },
    )
    assert create_appointment(ev1, None)["statusCode"] == 201

    # 2. Segunda cita de 10:30 a 11:30 (se cruza) -> 409 Conflict
    ev2 = make_jwt_event(
        **base_claims,
        body={
            "clientId": "cli-2",
            "clientName": "Ana Gómez",
            "service": "Control",
            "date": "2026-12-15",
            "startTime": "10:30",
            "endTime": "11:30",
            "price": 20,
        },
    )
    res2 = create_appointment(ev2, None)
    assert res2["statusCode"] == 409


def test_staff_cannot_invite_users(aws_mock_env):
    """Verifica que un usuario con rol STAFF reciba 403 Forbidden al intentar invitar personal."""
    ev_staff = make_jwt_event(
        tenant_id="tenant-alpha",
        role="STAFF",
        body={"email": "nuevo@empresa.com", "name": "Nuevo Empleado"},
    )
    res = invite_staff(ev_staff, None)
    assert res["statusCode"] == 403