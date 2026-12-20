
# Package the Get Profile Lambda
data "archive_file" "get_profile" {
  type        = "zip"
  source_dir  = "${path.module}/../backend/lambda/get-profile"
  output_path = "${path.module}/get-profile.zip"
}

# Allow the existing Lambda role to read user profiles
resource "aws_iam_role_policy" "get_profile_dynamodb" {
  name = "BlanketRun-UsersTable-Read"
  role = aws_iam_role.post_confirmation.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect   = "Allow"
      Action   = ["dynamodb:GetItem"]
      Resource = aws_dynamodb_table.users.arn
    }]
  })
}

# Get Profile Lambda
resource "aws_lambda_function" "get_profile" {
  function_name = "BlanketRun-GetProfile"
  role          = aws_iam_role.post_confirmation.arn

  runtime = "nodejs22.x"
  handler = "index.handler"

  filename         = data.archive_file.get_profile.output_path
  source_code_hash = data.archive_file.get_profile.output_base64sha256

  timeout     = 10
  memory_size = 128

  environment {
    variables = {
      USERS_TABLE = aws_dynamodb_table.users.name
    }
  }

  tags = local.common_tags

  depends_on = [
    aws_iam_role_policy.get_profile_dynamodb
  ]
}

# API Gateway HTTP API
resource "aws_apigatewayv2_api" "blanket_run" {
  name          = "BlanketRun-API"
  protocol_type = "HTTP"

  cors_configuration {
    allow_origins = ["http://127.0.0.1:5174"]
    allow_methods = ["GET", "PATCH", "POST", "OPTIONS"]
    allow_headers = ["authorization", "content-type"]
    max_age       = 300
  }

  tags = local.common_tags
}

# Cognito JWT Authorizer
resource "aws_apigatewayv2_authorizer" "cognito" {
  api_id          = aws_apigatewayv2_api.blanket_run.id
  name            = "BlanketRun-Cognito-Authorizer"
  authorizer_type = "JWT"

  identity_sources = ["$request.header.Authorization"]

  jwt_configuration {
    issuer = "https://cognito-idp.ap-south-1.amazonaws.com/${aws_cognito_user_pool.blanket_run.id}"
    audience = [
      aws_cognito_user_pool_client.blanket_run_web.id
    ]
  }
}

# Connect API Gateway to Lambda
resource "aws_apigatewayv2_integration" "get_profile" {
  api_id                 = aws_apigatewayv2_api.blanket_run.id
  integration_type       = "AWS_PROXY"
  integration_uri        = aws_lambda_function.get_profile.invoke_arn
  payload_format_version = "2.0"
}

# Protected GET /profile endpoint
resource "aws_apigatewayv2_route" "get_profile" {
  api_id             = aws_apigatewayv2_api.blanket_run.id
  route_key          = "GET /profile"
  target             = "integrations/${aws_apigatewayv2_integration.get_profile.id}"
  authorization_type = "JWT"
  authorizer_id      = aws_apigatewayv2_authorizer.cognito.id
}

# Allow API Gateway to invoke Lambda
resource "aws_lambda_permission" "get_profile_api" {
  statement_id  = "AllowAPIGatewayGetProfile"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.get_profile.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.blanket_run.execution_arn}/*/GET/profile"
}

# Automatically deploy API changes
resource "aws_apigatewayv2_stage" "default" {
  api_id      = aws_apigatewayv2_api.blanket_run.id
  name        = "$default"
  auto_deploy = true

  tags = local.common_tags
}

# API URL output
output "api_base_url" {
  value = aws_apigatewayv2_api.blanket_run.api_endpoint
}
