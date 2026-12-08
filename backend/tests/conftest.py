import os
import sys
import boto3
import pytest
from moto import mock_aws

# Añadir backend/src al path de Python
SRC_PATH = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "src"))
if SRC_PATH not in sys.path:
    sys.path.insert(0, SRC_PATH)

os.environ["AWS_DEFAULT_REGION"] = "us-east-2"
os.environ["AWS_ACCESS_KEY_ID"] = "testing"
os.environ["AWS_SECRET_ACCESS_KEY"] = "testing"
os.environ["TABLE_NAME"] = "saas-agenda-core-test"


@pytest.fixture
def aws_mock_env():
    with mock_aws():
        # 1. Crear tabla DynamoDB idéntica a la de Terraform
        dynamodb = boto3.resource("dynamodb", region_name="us-east-2")
        table = dynamodb.create_table(
            TableName="saas-agenda-core-test",
            KeySchema=[
                {"AttributeName": "PK", "KeyType": "HASH"},
                {"AttributeName": "SK", "KeyType": "RANGE"},
            ],
            AttributeDefinitions=[
                {"AttributeName": "PK", "AttributeType": "S"},
                {"AttributeName": "SK", "AttributeType": "S"},
                {"AttributeName": "GSI1PK", "AttributeType": "S"},
                {"AttributeName": "GSI1SK", "AttributeType": "S"},
            ],
            GlobalSecondaryIndexes=[
                {
                    "IndexName": "GSI1",
                    "KeySchema": [
                        {"AttributeName": "GSI1PK", "KeyType": "HASH"},
                        {"AttributeName": "GSI1SK", "KeyType": "RANGE"},
                    ],
                    "Projection": {"ProjectionType": "ALL"},
                }
            ],
            BillingMode="PAY_PER_REQUEST",
        )

        # 2. Crear User Pool de Cognito simulado
        cognito = boto3.client("cognito-idp", region_name="us-east-2")
        pool = cognito.create_user_pool(PoolName="saas-agenda-users-test")
        pool_id = pool["UserPool"]["Id"]
        os.environ["USER_POOL_ID"] = pool_id

        yield {"table": table, "cognito": cognito, "user_pool_id": pool_id}