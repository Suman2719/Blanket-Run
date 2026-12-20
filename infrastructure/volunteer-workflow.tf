
# =====================================================
# VOLUNTEER WORKFLOW - LAMBDA PACKAGE
# =====================================================

data "archive_file" "volunteer_workflow" {
  type        = "zip"
  source_dir  = "${path.module}/../backend/lambda/volunteer-workflow"
  output_path = "${path.module}/volunteer-workflow.zip"
}

# =====================================================
# IAM PERMISSIONS FOR VOLUNTEER WORKFLOW
# =====================================================

resource "aws_iam_role_policy" "volunteer_workflow_dynamodb" {
  name = "BlanketRun-VolunteerWorkflow-DynamoDB"
  role = aws_iam_role.post_confirmation.id

  policy = jsonencode({
    Version = "2012-10-17"

    Statement = [
      # Verify volunteer profile
      {
        Effect = "Allow"
        Action = [
          "dynamodb:GetItem"
        ]
        Resource = aws_dynamodb_table.users.arn
      },

      # Read available donations and atomically update donation quantity/status
      {
        Effect = "Allow"
        Action = [
          "dynamodb:Scan",
          "dynamodb:GetItem",
          "dynamodb:UpdateItem",
          "dynamodb:TransactWriteItems"
        ]
        Resource = aws_dynamodb_table.donations.arn
      },

      # Read shelter needs and atomically reserve/deliver inventory
      {
        Effect = "Allow"
        Action = [
          "dynamodb:Scan",
          "dynamodb:GetItem",
          "dynamodb:UpdateItem",
          "dynamodb:TransactWriteItems"
        ]
        Resource = aws_dynamodb_table.shelter_needs.arn
      },

      # Manage volunteer pickup claims
      {
        Effect = "Allow"
        Action = [
          "dynamodb:GetItem",
          "dynamodb:Query",
          "dynamodb:PutItem",
          "dynamodb:UpdateItem",
          "dynamodb:TransactWriteItems"
        ]
        Resource = [
          aws_dynamodb_table.pickup_claims.arn,
          "${aws_dynamodb_table.pickup_claims.arn}/index/VolunteerClaimsIndex"
        ]
      }
    ]
  })
}

# =====================================================
# VOLUNTEER WORKFLOW - LAMBDA FUNCTION
# =====================================================

resource "aws_lambda_function" "volunteer_workflow" {
  function_name    = "BlanketRun-VolunteerWorkflow"
  role             = aws_iam_role.post_confirmation.arn
  runtime          = "nodejs22.x"
  handler          = "index.handler"
  filename         = data.archive_file.volunteer_workflow.output_path
  source_code_hash = data.archive_file.volunteer_workflow.output_base64sha256

  timeout     = 15
  memory_size = 128

  environment {
    variables = {
      USERS_TABLE         = aws_dynamodb_table.users.name
      DONATIONS_TABLE     = aws_dynamodb_table.donations.name
      SHELTER_NEEDS_TABLE = aws_dynamodb_table.shelter_needs.name
      CLAIMS_TABLE        = aws_dynamodb_table.pickup_claims.name
    }
  }

  tags = local.common_tags

  depends_on = [
    aws_iam_role_policy.volunteer_workflow_dynamodb
  ]
}

# =====================================================
# API GATEWAY INTEGRATION
# =====================================================

resource "aws_apigatewayv2_integration" "volunteer_workflow" {
  api_id                 = aws_apigatewayv2_api.blanket_run.id
  integration_type       = "AWS_PROXY"
  integration_uri        = aws_lambda_function.volunteer_workflow.invoke_arn
  payload_format_version = "2.0"
}

# =====================================================
# GET AVAILABLE DONATIONS AND SMART MATCHES
# =====================================================

resource "aws_apigatewayv2_route" "volunteer_opportunities_get" {
  api_id             = aws_apigatewayv2_api.blanket_run.id
  route_key          = "GET /volunteer/opportunities"
  target             = "integrations/${aws_apigatewayv2_integration.volunteer_workflow.id}"
  authorization_type = "JWT"
  authorizer_id      = aws_apigatewayv2_authorizer.cognito.id
}

# =====================================================
# GET VOLUNTEER CLAIMS
# =====================================================

resource "aws_apigatewayv2_route" "volunteer_claims_get" {
  api_id             = aws_apigatewayv2_api.blanket_run.id
  route_key          = "GET /volunteer/claims"
  target             = "integrations/${aws_apigatewayv2_integration.volunteer_workflow.id}"
  authorization_type = "JWT"
  authorizer_id      = aws_apigatewayv2_authorizer.cognito.id
}

# =====================================================
# CLAIM DONATION
# =====================================================

resource "aws_apigatewayv2_route" "volunteer_claims_post" {
  api_id             = aws_apigatewayv2_api.blanket_run.id
  route_key          = "POST /volunteer/claims"
  target             = "integrations/${aws_apigatewayv2_integration.volunteer_workflow.id}"
  authorization_type = "JWT"
  authorizer_id      = aws_apigatewayv2_authorizer.cognito.id
}

# =====================================================
# UPDATE PICKUP / DELIVERY STATUS
# =====================================================

resource "aws_apigatewayv2_route" "volunteer_claims_patch" {
  api_id             = aws_apigatewayv2_api.blanket_run.id
  route_key          = "PATCH /volunteer/claims"
  target             = "integrations/${aws_apigatewayv2_integration.volunteer_workflow.id}"
  authorization_type = "JWT"
  authorizer_id      = aws_apigatewayv2_authorizer.cognito.id
}

# =====================================================
# ALLOW API GATEWAY TO INVOKE VOLUNTEER LAMBDA
# =====================================================

resource "aws_lambda_permission" "volunteer_workflow_api" {
  statement_id  = "AllowAPIGatewayVolunteerWorkflow"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.volunteer_workflow.function_name
  principal     = "apigateway.amazonaws.com"

  source_arn = "${aws_apigatewayv2_api.blanket_run.execution_arn}/*/*/volunteer/*"
}
