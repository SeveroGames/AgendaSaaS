output "dynamodb_table_name" {
  description = "Nombre de la tabla principal de DynamoDB"
  value       = aws_dynamodb_table.saas_core.name
}

output "cognito_user_pool_id" {
  description = "ID del User Pool de Cognito"
  value       = aws_cognito_user_pool.main.id
}

output "cognito_client_id" {
  description = "ID del cliente web de Cognito"
  value       = aws_cognito_user_pool_client.web_client.id
}

output "api_lambda_role_arn" {
  description = "ARN del rol IAM para las Lambdas de API"
  value       = aws_iam_role.api_lambda_role.arn
}

output "auth_trigger_role_arn" {
  description = "ARN del rol IAM para el trigger de Cognito"
  value       = aws_iam_role.auth_trigger_role.arn
}

output "api_base_url" {
  description = "URL base de API Gateway para conectar el Frontend"
  value       = aws_apigatewayv2_api.saas_api.api_endpoint
}

output "frontend_bucket_name" {
  description = "Nombre del bucket S3 privado del Frontend"
  value       = aws_s3_bucket.frontend.id
}

output "cloudfront_distribution_id" {
  description = "ID de distribución CloudFront (para invalidar caché)"
  value       = aws_cloudfront_distribution.frontend_cdn.id
}

output "frontend_https_url" {
  description = "URL pública HTTPS en producción de la aplicación"
  value       = "https://${aws_cloudfront_distribution.frontend_cdn.domain_name}"
}