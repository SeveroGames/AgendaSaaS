import json
import os
from datetime import datetime, timezone
import boto3
from botocore.exceptions import ClientError

from middleware.auth_context import (
    AuthError,
    build_response,
    get_tenant_context,
    require_admin,
)

cognito = boto3.client("cognito-idp")
dynamodb = boto3.resource("dynamodb")

USER_POOL_ID = os.environ["USER_POOL_ID"]
TABLE_NAME = os.environ["TABLE_NAME"]


def invite_staff(event, context):
    """
    POST /staff/invite
    Permite a un ADMIN crear un empleado bajo su mismo tenant_id.
    """
    try:
        auth = get_tenant_context(event)
        require_admin(auth)

        body = json.loads(event.get("body") or "{}")
        staff_email = body.get("email", "").strip().lower()
        staff_name = body.get("name", "").strip()

        if not staff_email or "@" not in staff_email:
            return build_response(400, {"error": "Debe proporcionar un correo electrónico válido."})

        # Crear usuario en Cognito heredando el tenant_id del ADMIN
        cognito_resp = cognito.admin_create_user(
            UserPoolId=USER_POOL_ID,
            Username=staff_email,
            UserAttributes=[
                {"Name": "email", "Value": staff_email},
                {"Name": "email_verified", "Value": "true"},
                {"Name": "custom:tenant_id", "Value": auth["tenant_id"]},
                {"Name": "custom:role", "Value": "STAFF"},
            ],
            DesiredDeliveryMediums=["EMAIL"],
        )

        sub = next(
            attr["Value"]
            for attr in cognito_resp["User"]["Attributes"]
            if attr["Name"] == "sub"
        )

        # Guardar registro del empleado en DynamoDB aislado por PK = TENANT#<id>
        table = dynamodb.Table(TABLE_NAME)
        now_iso = datetime.now(timezone.utc).isoformat()

        table.put_item(
            Item={
                "PK": f"TENANT#{auth['tenant_id']}",
                "SK": f"USER#{sub}",
                "GSI1PK": f"USER#{staff_email}",
                "GSI1SK": f"TENANT#{auth['tenant_id']}",
                "userId": sub,
                "tenantId": auth["tenant_id"],
                "email": staff_email,
                "name": staff_name or staff_email.split("@")[0],
                "role": "STAFF",
                "status": "INVITED",
                "createdAt": now_iso,
            }
        )

        return build_response(
            201,
            {
                "message": "Empleado invitado correctamente.",
                "staff": {
                    "userId": sub,
                    "email": staff_email,
                    "role": "STAFF",
                    "tenantId": auth["tenant_id"],
                },
            },
        )

    except AuthError as err:
        return build_response(err.status_code, {"error": err.message})
    except ClientError as exc:
        code = exc.response["Error"]["Code"]
        if code == "UsernameExistsException":
            return build_response(409, {"error": "El correo ya está registrado en el sistema."})
        return build_response(500, {"error": exc.response["Error"]["Message"]})
    except Exception as exc:
        return build_response(500, {"error": f"Error interno: {str(exc)}"})