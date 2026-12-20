
data "archive_file" "admin_approval" {
  type        = "zip"
  source_dir  = "${path.module}/../backend/lambda/admin-approval"
  output_path = "${path.module}/admin-approval.zip"
}

# =====================================================
# IAM PERMISSIONS FOR ADMIN AND SHELTER OPERATIONS
# =====================================================

resource "aws_iam_role_policy" "admin_approval_dynamodb" {
  name = "BlanketRun-AdminApproval-DynamoDB"
  role = aws_iam_role.post_confirmation.id

  policy = jsonencode({
    Version = "2012-10-17"

    Statement = [
      # User profile operations
      {
        Effect = "Allow"
        Action = [
          "dynamodb:GetItem",
          "dynamodb:UpdateItem"
        ]
        Resource = aws_dynamodb_table.users.arn
      },

      # Pending shelter and volunteer application queries
      {
        Effect = "Allow"
        Action = [
          "dynamodb:Query"
        ]
        Resource = "${aws_dynamodb_table.users.arn}/index/RoleApprovalIndex"
      },

      # Donation quality review
      {
        Effect = "Allow"
        Action = [
          "dynamodb:Scan",
          "dynamodb:UpdateItem"
        ]
        Resource = aws_dynamodb_table.donations.arn
      },

      # Shelter needs management
      {
        Effect = "Allow"
        Action = [
          "dynamodb:Query",
          "dynamodb:PutItem",
          "dynamodb:UpdateItem"
        ]
        Resource = aws_dynamodb_table.shelter_needs.arn
      }
    ]
  })
}

# =====================================================
# ADMIN AND SHELTER LAMBDA
# =====================================================

resource "aws_lambda_function" "admin_approval" {
  function_name    = "BlanketRun-AdminApproval"
  role             = aws_iam_role.post_confirmation.arn
  runtime          = "nodejs22.x"
  handler          = "index.handler"
  filename         = data.archive_file.admin_approval.output_path
  source_code_hash = data.archive_file.admin_approval.output_base64sha256

  timeout     = 10
  memory_size = 128

  environment {
    variables = {
      USERS_TABLE         = aws_dynamodb_table.users.name
      DONATIONS_TABLE     = aws_dynamodb_table.donations.name
      SHELTER_NEEDS_TABLE = aws_dynamodb_table.shelter_needs.name
    }
  }

  tags = local.common_tags

  depends_on = [
    aws_iam_role_policy.admin_approval_dynamodb
  ]
}

# =====================================================
# API GATEWAY INTEGRATION
# =====================================================

resource "aws_apigatewayv2_integration" "admin_approval" {
  api_id                 = aws_apigatewayv2_api.blanket_run.id
  integration_type       = "AWS_PROXY"
  integration_uri        = aws_lambda_function.admin_approval.invoke_arn
  payload_format_version = "2.0"
}

# =====================================================
# ADMIN REGISTRATION ROUTES
# =====================================================

resource "aws_apigatewayv2_route" "admin_applications_get" {
  api_id             = aws_apigatewayv2_api.blanket_run.id
  route_key          = "GET /admin/applications"
  target             = "integrations/${aws_apigatewayv2_integration.admin_approval.id}"
  authorization_type = "JWT"
  authorizer_id      = aws_apigatewayv2_authorizer.cognito.id
}

resource "aws_apigatewayv2_route" "admin_applications_patch" {
  api_id             = aws_apigatewayv2_api.blanket_run.id
  route_key          = "PATCH /admin/applications"
  target             = "integrations/${aws_apigatewayv2_integration.admin_approval.id}"
  authorization_type = "JWT"
  authorizer_id      = aws_apigatewayv2_authorizer.cognito.id
}

# =====================================================
# ADMIN DONATION REVIEW ROUTES
# =====================================================

resource "aws_apigatewayv2_route" "admin_donations_get" {
  api_id             = aws_apigatewayv2_api.blanket_run.id
  route_key          = "GET /admin/donations"
  target             = "integrations/${aws_apigatewayv2_integration.admin_approval.id}"
  authorization_type = "JWT"
  authorizer_id      = aws_apigatewayv2_authorizer.cognito.id
}

resource "aws_apigatewayv2_route" "admin_donations_patch" {
  api_id             = aws_apigatewayv2_api.blanket_run.id
  route_key          = "PATCH /admin/donations"
  target             = "integrations/${aws_apigatewayv2_integration.admin_approval.id}"
  authorization_type = "JWT"
  authorizer_id      = aws_apigatewayv2_authorizer.cognito.id
}

# =====================================================
# SHELTER NEEDS ROUTES
# =====================================================

resource "aws_apigatewayv2_route" "shelter_needs_get" {
  api_id             = aws_apigatewayv2_api.blanket_run.id
  route_key          = "GET /shelter/needs"
  target             = "integrations/${aws_apigatewayv2_integration.admin_approval.id}"
  authorization_type = "JWT"
  authorizer_id      = aws_apigatewayv2_authorizer.cognito.id
}

resource "aws_apigatewayv2_route" "shelter_needs_post" {
  api_id             = aws_apigatewayv2_api.blanket_run.id
  route_key          = "POST /shelter/needs"
  target             = "integrations/${aws_apigatewayv2_integration.admin_approval.id}"
  authorization_type = "JWT"
  authorizer_id      = aws_apigatewayv2_authorizer.cognito.id
}

resource "aws_apigatewayv2_route" "shelter_needs_patch" {
  api_id             = aws_apigatewayv2_api.blanket_run.id
  route_key          = "PATCH /shelter/needs"
  target             = "integrations/${aws_apigatewayv2_integration.admin_approval.id}"
  authorization_type = "JWT"
  authorizer_id      = aws_apigatewayv2_authorizer.cognito.id
}

# =====================================================
# ALLOW API GATEWAY TO INVOKE ADMIN/SHELTER LAMBDA
# =====================================================

resource "aws_lambda_permission" "admin_approval_api" {
  statement_id  = "AllowAPIGatewayAdminApproval"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.admin_approval.function_name
  principal     = "apigateway.amazonaws.com"

  source_arn = "${aws_apigatewayv2_api.blanket_run.execution_arn}/*/*/*"
}
