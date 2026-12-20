
# ==========================================
# Blanket Run - Post Confirmation Lambda
# ==========================================

# Package Lambda code and its dependencies.
data "archive_file" "post_confirmation" {
  type        = "zip"
  source_dir  = "${path.module}/../backend/lambda/post-confirmation"
  output_path = "${path.module}/post-confirmation.zip"
}

# ==========================================
# Lambda Execution Role
# ==========================================

resource "aws_iam_role" "post_confirmation" {
  name = "BlanketRun-PostConfirmation-Role"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"

    Statement = [
      {
        Effect = "Allow"

        Principal = {
          Service = "lambda.amazonaws.com"
        }

        Action = "sts:AssumeRole"
      }
    ]
  })

  tags = local.common_tags
}

# Allow Lambda to write its execution logs.
resource "aws_iam_role_policy_attachment" "post_confirmation_logs" {
  role = aws_iam_role.post_confirmation.name

  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
}

# Allow only PutItem access to the Users table.
resource "aws_iam_role_policy" "post_confirmation_dynamodb" {
  name = "BlanketRun-UsersTable-Write"
  role = aws_iam_role.post_confirmation.id

  policy = jsonencode({
    Version = "2012-10-17"

    Statement = [
      {
        Effect = "Allow"

        Action = [
          "dynamodb:PutItem"
        ]

        Resource = aws_dynamodb_table.users.arn
      }
    ]
  })
}

# ==========================================
# Lambda Function
# ==========================================

resource "aws_lambda_function" "post_confirmation" {
  function_name = "BlanketRun-PostConfirmation"

  role = aws_iam_role.post_confirmation.arn

  runtime = "nodejs22.x"
  handler = "index.handler"

  filename         = data.archive_file.post_confirmation.output_path
  source_code_hash = data.archive_file.post_confirmation.output_base64sha256

  timeout     = 10
  memory_size = 128

  environment {
    variables = {
      USERS_TABLE = aws_dynamodb_table.users.name
    }
  }

  tags = local.common_tags

  depends_on = [
    aws_iam_role_policy_attachment.post_confirmation_logs,
    aws_iam_role_policy.post_confirmation_dynamodb
  ]
}

# ==========================================
# Allow Cognito to Invoke Lambda
# ==========================================

resource "aws_lambda_permission" "cognito_invoke" {
  statement_id  = "AllowCognitoPostConfirmation"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.post_confirmation.function_name
  principal     = "cognito-idp.amazonaws.com"

  # Restrict invocation to Cognito user pools
  # in this AWS account and region.
  source_arn = aws_cognito_user_pool.blanket_run.arn
}
