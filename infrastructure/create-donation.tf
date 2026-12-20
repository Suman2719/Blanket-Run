
data "archive_file" "create_donation" {
  type        = "zip"
  source_dir  = "${path.module}/../backend/lambda/create-donation"
  output_path = "${path.module}/create-donation.zip"
}

resource "aws_iam_role_policy" "create_donation_dynamodb" {
  name = "BlanketRun-CreateDonation-DynamoDB"
  role = aws_iam_role.post_confirmation.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "dynamodb:GetItem"
        ]
        Resource = aws_dynamodb_table.users.arn
      },
      {
        Effect = "Allow"
        Action = [
          "dynamodb:PutItem"
        ]
        Resource = aws_dynamodb_table.donations.arn
      }
    ]
  })
}

resource "aws_lambda_function" "create_donation" {
  function_name    = "BlanketRun-CreateDonation"
  role             = aws_iam_role.post_confirmation.arn
  runtime          = "nodejs22.x"
  handler          = "index.handler"
  filename         = data.archive_file.create_donation.output_path
  source_code_hash = data.archive_file.create_donation.output_base64sha256

  timeout     = 10
  memory_size = 128

  environment {
    variables = {
      USERS_TABLE     = aws_dynamodb_table.users.name
      DONATIONS_TABLE = aws_dynamodb_table.donations.name
    }
  }

  tags = local.common_tags

  depends_on = [
    aws_iam_role_policy.create_donation_dynamodb
  ]
}

resource "aws_apigatewayv2_integration" "create_donation" {
  api_id                 = aws_apigatewayv2_api.blanket_run.id
  integration_type       = "AWS_PROXY"
  integration_uri        = aws_lambda_function.create_donation.invoke_arn
  payload_format_version = "2.0"
}

resource "aws_apigatewayv2_route" "create_donation" {
  api_id             = aws_apigatewayv2_api.blanket_run.id
  route_key          = "POST /donations"
  target             = "integrations/${aws_apigatewayv2_integration.create_donation.id}"
  authorization_type = "JWT"
  authorizer_id      = aws_apigatewayv2_authorizer.cognito.id
}

resource "aws_lambda_permission" "create_donation_api" {
  statement_id  = "AllowAPIGatewayCreateDonation"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.create_donation.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.blanket_run.execution_arn}/*/POST/donations"
}
