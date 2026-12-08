locals {
  api_routes = {
    invite_staff = {
      handler   = "handlers.staff_handler.invite_staff"
      route_key = "POST /staff/invite"
    }
    create_client = {
      handler   = "handlers.clients_handler.create_client"
      route_key = "POST /clients"
    }
    list_clients = {
      handler   = "handlers.clients_handler.list_clients"
      route_key = "GET /clients"
    }
    create_appointment = {
      handler   = "handlers.appointments_handler.create_appointment"
      route_key = "POST /appointments"
    }
    list_appointments = {
      handler   = "handlers.appointments_handler.list_appointments"
      route_key = "GET /appointments"
    }
    update_appointment_status = {
      handler   = "handlers.appointments_handler.update_appointment_status"
      route_key = "PATCH /appointments/status"
    }
    create_invoice = {
      handler   = "handlers.invoices_handler.create_invoice"
      route_key = "POST /invoices"
    }
    list_invoices = {
      handler   = "handlers.invoices_handler.list_invoices"
      route_key = "GET /invoices"
    }
    mark_invoice_paid = {
      handler   = "handlers.invoices_handler.mark_invoice_paid"
      route_key = "PATCH /invoices/pay"
    }
  }
}

# 1. API Gateway HTTP API (v2) con soporte CORS
resource "aws_apigatewayv2_api" "saas_api" {
  name          = "${var.project_name}-http-api-${var.environment}"
  protocol_type = "HTTP"

  cors_configuration {
    allow_origins = ["*"]
    allow_methods = ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"]
    allow_headers = ["Content-Type", "Authorization"]
    max_age       = 3600
  }
}

resource "aws_apigatewayv2_stage" "default" {
  api_id      = aws_apigatewayv2_api.saas_api.id
  name        = "$default"
  auto_deploy = true

  default_route_settings {
    throttling_burst_limit = 50 # Máximo 50 peticiones simultáneas en ráfaga
    throttling_rate_limit  = 25 # Máximo 25 peticiones por segundo sostenidas
  }
}

# 2. Autorizador JWT conectado a nuestro Cognito User Pool
resource "aws_apigatewayv2_authorizer" "cognito_jwt" {
  api_id           = aws_apigatewayv2_api.saas_api.id
  authorizer_type  = "JWT"
  identity_sources = ["$request.header.Authorization"]
  name             = "cognito-jwt-authorizer"

  jwt_configuration {
    audience = [aws_cognito_user_pool_client.web_client.id]
    issuer   = "https://${aws_cognito_user_pool.main.endpoint}"
  }
}

# 3. Funciones Lambda de Negocio
resource "aws_lambda_function" "api_handlers" {
  for_each = local.api_routes

  function_name    = "${var.project_name}-${each.key}-${var.environment}"
  role             = aws_iam_role.api_lambda_role.arn
  handler          = each.value.handler
  runtime          = "python3.12"
  filename         = data.archive_file.backend_zip.output_path
  source_code_hash = data.archive_file.backend_zip.output_base64sha256
  timeout          = 10
  memory_size      = 128

  environment {
    variables = {
      TABLE_NAME   = aws_dynamodb_table.saas_core.name
      USER_POOL_ID = aws_cognito_user_pool.main.id
    }
  }
}

# 4. Integraciones, Rutas Protegidas y Permisos de Ejecución
resource "aws_apigatewayv2_integration" "lambda_integrations" {
  for_each = local.api_routes

  api_id                 = aws_apigatewayv2_api.saas_api.id
  integration_type       = "AWS_PROXY"
  integration_uri        = aws_lambda_function.api_handlers[each.key].invoke_arn
  payload_format_version = "2.0"
}

resource "aws_apigatewayv2_route" "protected_routes" {
  for_each = local.api_routes

  api_id             = aws_apigatewayv2_api.saas_api.id
  route_key          = each.value.route_key
  target             = "integrations/${aws_apigatewayv2_integration.lambda_integrations[each.key].id}"
  authorization_type = "JWT"
  authorizer_id      = aws_apigatewayv2_authorizer.cognito_jwt.id
}

resource "aws_lambda_permission" "apigw_invoke" {
  for_each = local.api_routes

  statement_id  = "AllowExecutionFromAPIGateway-${each.key}"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.api_handlers[each.key].function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.saas_api.execution_arn}/*/*"
}