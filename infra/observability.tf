# 1. Retención de logs a 7 días (mantiene el almacenamiento dentro de los 5 GB Always Free)
resource "aws_cloudwatch_log_group" "post_confirmation_logs" {
  name              = "/aws/lambda/${aws_lambda_function.post_confirmation.function_name}"
  retention_in_days = 7
}

resource "aws_cloudwatch_log_group" "api_handlers_logs" {
  for_each = local.api_routes

  name              = "/aws/lambda/${aws_lambda_function.api_handlers[each.key].function_name}"
  retention_in_days = 7
}

# 2. Canal de notificaciones SNS por correo electrónico
resource "aws_sns_topic" "ops_alerts" {
  name = "${var.project_name}-ops-alerts-${var.environment}"
}

resource "aws_sns_topic_subscription" "email_alert" {
  topic_arn = aws_sns_topic.ops_alerts.arn
  protocol  = "email"
  endpoint  = var.alert_email
}

# 3. Alarma de errores internos 5XX en API Gateway
resource "aws_cloudwatch_metric_alarm" "api_5xx_alarm" {
  alarm_name          = "${var.project_name}-api-5xx-errors-${var.environment}"
  comparison_operator = "GreaterThanOrEqualToThreshold"
  evaluation_periods  = 1
  metric_name         = "5xx"
  namespace           = "AWS/ApiGateway"
  period              = 300
  statistic           = "Sum"
  threshold           = 3
  alarm_description   = "Alerta crítica: 3 o más errores 5XX en API Gateway en 5 minutos"
  treat_missing_data  = "notBreaching"
  alarm_actions       = [aws_sns_topic.ops_alerts.arn]

  dimensions = {
    ApiId = aws_apigatewayv2_api.saas_api.id
  }
}

# 4. Alarma de fallos en el aprovisionamiento de nuevos Tenants (Cognito Trigger)
resource "aws_cloudwatch_metric_alarm" "onboarding_errors_alarm" {
  alarm_name          = "${var.project_name}-onboarding-errors-${var.environment}"
  comparison_operator = "GreaterThanOrEqualToThreshold"
  evaluation_periods  = 1
  metric_name         = "Errors"
  namespace           = "AWS/Lambda"
  period              = 300
  statistic           = "Sum"
  threshold           = 1
  alarm_description   = "Alerta crítica: Fallo al aprovisionar un nuevo Tenant en Cognito"
  treat_missing_data  = "notBreaching"
  alarm_actions       = [aws_sns_topic.ops_alerts.arn]

  dimensions = {
    FunctionName = aws_lambda_function.post_confirmation.function_name
  }
}

# Importación de Log Groups creados automáticamente por AWS Lambda en pruebas previas
import {
  to = aws_cloudwatch_log_group.post_confirmation_logs
  id = "/aws/lambda/saas-agenda-post-confirmation-dev"
}

import {
  to = aws_cloudwatch_log_group.api_handlers_logs["invite_staff"]
  id = "/aws/lambda/saas-agenda-invite_staff-dev"
}

import {
  to = aws_cloudwatch_log_group.api_handlers_logs["create_client"]
  id = "/aws/lambda/saas-agenda-create_client-dev"
}

import {
  to = aws_cloudwatch_log_group.api_handlers_logs["list_clients"]
  id = "/aws/lambda/saas-agenda-list_clients-dev"
}

import {
  to = aws_cloudwatch_log_group.api_handlers_logs["create_appointment"]
  id = "/aws/lambda/saas-agenda-create_appointment-dev"
}

import {
  to = aws_cloudwatch_log_group.api_handlers_logs["list_appointments"]
  id = "/aws/lambda/saas-agenda-list_appointments-dev"
}

import {
  to = aws_cloudwatch_log_group.api_handlers_logs["update_appointment_status"]
  id = "/aws/lambda/saas-agenda-update_appointment_status-dev"
}

import {
  to = aws_cloudwatch_log_group.api_handlers_logs["create_invoice"]
  id = "/aws/lambda/saas-agenda-create_invoice-dev"
}

import {
  to = aws_cloudwatch_log_group.api_handlers_logs["list_invoices"]
  id = "/aws/lambda/saas-agenda-list_invoices-dev"
}

import {
  to = aws_cloudwatch_log_group.api_handlers_logs["mark_invoice_paid"]
  id = "/aws/lambda/saas-agenda-mark_invoice_paid-dev"
}