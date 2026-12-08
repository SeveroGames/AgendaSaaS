import os
import boto3
from boto3.dynamodb.conditions import Key

dynamodb = boto3.resource("dynamodb")
TABLE_NAME = os.environ["TABLE_NAME"]


def get_table():
    return dynamodb.Table(TABLE_NAME)


def put_tenant_item(tenant_id: str, sk: str, data: dict) -> dict:
    """Guarda un registro aislado bajo la partición PK = TENANT#<tenant_id>."""
    table = get_table()
    item = {
        "PK": f"TENANT#{tenant_id}",
        "SK": sk,
        "tenantId": tenant_id,
        **data,
    }
    table.put_item(Item=item)
    return item


def query_by_prefix(tenant_id: str, sk_prefix: str) -> list:
    """Consulta registros de un tenant filtrando por prefijo de Sort Key."""
    table = get_table()
    response = table.query(
        KeyConditionExpression=Key("PK").eq(f"TENANT#{tenant_id}")
        & Key("SK").begins_with(sk_prefix)
    )
    return response.get("Items", [])


def update_item_status(tenant_id: str, sk: str, new_status: str, updated_at: str) -> dict:
    """Actualiza el campo status de un registro existente del tenant."""
    table = get_table()
    response = table.update_item(
        Key={"PK": f"TENANT#{tenant_id}", "SK": sk},
        UpdateExpression="SET #st = :st, updatedAt = :ua",
        ExpressionAttributeNames={"#st": "status"},
        ExpressionAttributeValues={":st": new_status, ":ua": updated_at},
        ConditionExpression="attribute_exists(PK)",
        ReturnValues="ALL_NEW",
    )
    return response.get("Attributes", {})