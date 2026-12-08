# Empaquetar automáticamente el código Python del backend
data "archive_file" "backend_zip" {
  type        = "zip"
  source_dir  = "${path.module}/../backend/src"
  output_path = "${path.module}/.build/backend.zip"
}

# Función Lambda para Post-Confirmation de Cognito
resource "aws_lambda_function" "post_confirmation" {
  function_name    = "${var.project_name}-post-confirmation-${var.environment}"
  role             = aws_iam_role.auth_trigger_role.arn
  handler          = "triggers.post_confirmation.handler"
  runtime          = "python3.12"
  filename         = data.archive_file.backend_zip.output_path
  source_code_hash = data.archive_file.backend_zip.output_base64sha256
  timeout          = 10
  memory_size      = 128

  environment {
    variables = {
      TABLE_NAME = aws_dynamodb_table.saas_core.name
    }
  }
}

# Permiso explícito para que Cognito invoque esta Lambda
resource "aws_lambda_permission" "allow_cognito_post_confirmation" {
  statement_id  = "AllowExecutionFromCognito"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.post_confirmation.function_name
  principal     = "cognito-idp.amazonaws.com"
  source_arn    = aws_cognito_user_pool.main.arn
}