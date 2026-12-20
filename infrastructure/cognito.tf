
# ==========================================
# Blanket Run - Amazon Cognito User Pool
# ==========================================

resource "aws_cognito_user_pool" "blanket_run" {
  name = "BlanketRun-Users"

  username_attributes      = ["email"]
  auto_verified_attributes = ["email"]

  deletion_protection = "ACTIVE"
  mfa_configuration   = "OFF"

  password_policy {
    minimum_length                   = 8
    require_lowercase                = true
    require_uppercase                = true
    require_numbers                  = true
    require_symbols                  = true
    temporary_password_validity_days = 7
  }

  account_recovery_setting {
    recovery_mechanism {
      name     = "verified_email"
      priority = 1
    }
  }
  lambda_config {
    post_confirmation = aws_lambda_function.post_confirmation.arn
  }
  tags = {
    Project     = "BlanketRun"
    Environment = "Hackathon"
  }
}

# ==========================================
# React Browser Application Client
# ==========================================

resource "aws_cognito_user_pool_client" "blanket_run_web" {
  name         = "BlanketRun-React-Client"
  user_pool_id = aws_cognito_user_pool.blanket_run.id

  generate_secret = false

  explicit_auth_flows = [
    "ALLOW_USER_SRP_AUTH",
    "ALLOW_USER_PASSWORD_AUTH",
    "ALLOW_REFRESH_TOKEN_AUTH"
  ]

  prevent_user_existence_errors = "ENABLED"

  enable_token_revocation = true

  access_token_validity  = 60
  id_token_validity      = 60
  refresh_token_validity = 30

  token_validity_units {
    access_token  = "minutes"
    id_token      = "minutes"
    refresh_token = "days"
  }
}

# ==========================================
# Cognito Outputs
# ==========================================

output "cognito_user_pool_id" {
  value = aws_cognito_user_pool.blanket_run.id
}

output "cognito_user_pool_client_id" {
  value = aws_cognito_user_pool_client.blanket_run_web.id
}

output "cognito_user_pool_endpoint" {
  value = aws_cognito_user_pool.blanket_run.endpoint
}
