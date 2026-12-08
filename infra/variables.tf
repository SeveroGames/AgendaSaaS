variable "aws_region" {
  description = "Región de AWS para el despliegue"
  type        = string
  default     = "us-east-2"
}

variable "aws_profile" {
  description = "Perfil local de AWS CLI"
  type        = string
  default     = "saas-dev"
}

variable "project_name" {
  description = "Prefijo para nombrar los recursos"
  type        = string
  default     = "saas-agenda"
}

variable "environment" {
  description = "Entorno de ejecución"
  type        = string
  default     = "dev"
}

variable "alert_email" {
  description = "Correo electrónico para recibir alertas críticas de CloudWatch"
  type        = string
  default     = "stivzeregga2014@gmail.com"
}