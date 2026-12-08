import os
import uuid
from datetime import datetime, timezone
import boto3
from botocore.exceptions import ClientError

dynamodb = boto3.resource("dynamodb")
cognito = boto3.client("cognito-idp")

TABLE_NAME = os.environ["TABLE_NAME"]


def handler(event, context):
    """
    Cognito Post-Confirmation Trigger.
    Crea automáticamente el Tenant (empresa) y asigna rol ADMIN
    cuando un usuario nuevo confirma su registro.
    """
    # Solo actuar en confirmación de registro inicial (ignorar recuperación de contraseña)
    if event.get("triggerSource") != "PostConfirmation_ConfirmSignUp":
        return event

    user_pool_id = event["userPoolId"]
    username = event["userName"]
    user_attrs = event["request"]["userAttributes"]

    email = user_attrs.get("email", "")
    sub = user_attrs.get("sub", username)
    existing_tenant = user_attrs.get("custom:tenant_id")

    # Si el usuario ya tiene tenant_id (ej. fue invitado como STAFF), no crear nueva empresa
    if existing_tenant:
        return event

    tenant_id = str(uuid.uuid4())
    now_iso = datetime.now(timezone.utc).isoformat()
    company_name = email.split("@")[0].capitalize() + " Workspace"

    table = dynamodb.Table(TABLE_NAME)

    try:
        # 1. Crear registro de metadata de la empresa (Tenant)
        table.put_item(
            Item={
                "PK": f"TENANT#{tenant_id}",
                "SK": "METADATA",
                "tenantId": tenant_id,
                "companyName": company_name,
                "ownerEmail": email,
                "plan": "FREE",
                "status": "ACTIVE",
                "createdAt": now_iso,
            },
            ConditionExpression="attribute_not_exists(PK)",
        )

        # 2. Crear perfil del usuario administrador dentro del Tenant
        table.put_item(
            Item={
                "PK": f"TENANT#{tenant_id}",
                "SK": f"USER#{sub}",
                "GSI1PK": f"USER#{email}",
                "GSI1SK": f"TENANT#{tenant_id}",
                "userId": sub,
                "tenantId": tenant_id,
                "email": email,
                "role": "ADMIN",
                "status": "ACTIVE",
                "createdAt": now_iso,
            }
        )

        # 3. Inyectar tenant_id y role en los atributos de Cognito
        cognito.admin_update_user_attributes(
            UserPoolId=user_pool_id,
            Username=username,
            UserAttributes=[
                {"Name": "custom:tenant_id", "Value": tenant_id},
                {"Name": "custom:role", "Value": "ADMIN"},
            ],
        )

    except ClientError as exc:
        print(f"[ERROR] Fallo en onboarding para {email}: {exc.response['Error']['Message']}")
        raise

    return event