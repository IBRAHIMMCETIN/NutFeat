# T0.3 — API katmanı: Lambda (Node.js 22, ARM64) + HTTP API Gateway (JWT authorizer + CORS) + loglar + IAM.
# Lambda paketi önce derlenmelidir:  pnpm --filter @nutfeat/api build  (apps/api/dist/api/index.mjs)

locals {
  api_name   = "nutfeat-dev-api"
  api_bundle = "${path.module}/../../../apps/api/dist/api"
}

data "aws_caller_identity" "current" {}
data "aws_region" "current" {}

data "archive_file" "api" {
  type        = "zip"
  source_dir  = local.api_bundle
  output_path = "${path.module}/.build/api.zip"
}

# --- Loglar -----------------------------------------------------------------

resource "aws_cloudwatch_log_group" "api_lambda" {
  name              = "/aws/lambda/${local.api_name}"
  retention_in_days = 30
}

resource "aws_cloudwatch_log_group" "api_gateway" {
  name              = "/aws/apigateway/${local.api_name}"
  retention_in_days = 30
}

# --- IAM (en az yetki) ------------------------------------------------------

data "aws_iam_policy_document" "lambda_assume" {
  statement {
    actions = ["sts:AssumeRole"]
    principals {
      type        = "Service"
      identifiers = ["lambda.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "api_lambda" {
  name               = "${local.api_name}-role"
  assume_role_policy = data.aws_iam_policy_document.lambda_assume.json
}

data "aws_iam_policy_document" "api_lambda" {
  statement {
    sid       = "Logs"
    actions   = ["logs:CreateLogStream", "logs:PutLogEvents"]
    resources = ["${aws_cloudwatch_log_group.api_lambda.arn}:*"]
  }

  # Kural 2: Scan izni bilinçli olarak verilmez.
  statement {
    sid = "DynamoDbSingleTable"
    actions = [
      "dynamodb:GetItem",
      "dynamodb:BatchGetItem",
      "dynamodb:PutItem",
      "dynamodb:UpdateItem",
      "dynamodb:DeleteItem",
      "dynamodb:BatchWriteItem",
      "dynamodb:ConditionCheckItem",
      "dynamodb:Query",
    ]
    resources = [aws_dynamodb_table.main.arn, "${aws_dynamodb_table.main.arn}/index/*"]
  }

  # Presigned PUT/GET URL'leri Lambda rolünün yetkisiyle imzalanır; yalnızca tenants/ önekine.
  statement {
    sid       = "MediaObjects"
    actions   = ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"]
    resources = ["${aws_s3_bucket.media.arn}/tenants/*"]
  }

  statement {
    sid = "CognitoClientAdmin"
    actions = [
      "cognito-idp:AdminCreateUser",
      "cognito-idp:AdminDeleteUser",
      "cognito-idp:AdminSetUserPassword",
      "cognito-idp:AdminUpdateUserAttributes",
      "cognito-idp:AdminGetUser",
      # Faz 2: Super Admin diyetisyen hesabını pasife alır / yeniden açar.
      "cognito-idp:AdminDisableUser",
      "cognito-idp:AdminEnableUser",
    ]
    resources = [aws_cognito_user_pool.users.arn]
  }
}

resource "aws_iam_role_policy" "api_lambda" {
  name   = "${local.api_name}-policy"
  role   = aws_iam_role.api_lambda.id
  policy = data.aws_iam_policy_document.api_lambda.json
}

# --- Lambda -----------------------------------------------------------------

resource "aws_lambda_function" "api" {
  function_name    = local.api_name
  role             = aws_iam_role.api_lambda.arn
  runtime          = "nodejs22.x"
  architectures    = ["arm64"]
  handler          = "index.handler"
  filename         = data.archive_file.api.output_path
  source_code_hash = data.archive_file.api.output_base64sha256
  memory_size      = 512
  timeout          = 15

  environment {
    variables = {
      NUTFEAT_STAGE         = "dev"
      TABLE_NAME            = aws_dynamodb_table.main.name
      MEDIA_BUCKET          = aws_s3_bucket.media.bucket
      COGNITO_USER_POOL_ID  = aws_cognito_user_pool.users.id
      COGNITO_APP_CLIENT_ID = aws_cognito_user_pool_client.app.id
      COGNITO_TOKEN_USE     = "id"
      LOG_LEVEL             = "info"
      NODE_OPTIONS          = "--enable-source-maps"
    }
  }

  logging_config {
    log_format = "Text"
    log_group  = aws_cloudwatch_log_group.api_lambda.name
  }

  depends_on = [aws_iam_role_policy.api_lambda]
}

# --- HTTP API Gateway -------------------------------------------------------

resource "aws_apigatewayv2_api" "http" {
  name          = local.api_name
  protocol_type = "HTTP"

  cors_configuration {
    allow_origins = ["*"]
    allow_methods = ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"]
    allow_headers = ["authorization", "content-type"]
    max_age       = 3600
  }
}

# Derinlemesine savunma: token API Gateway'de ve Lambda içinde ayrı ayrı doğrulanır.
resource "aws_apigatewayv2_authorizer" "cognito" {
  api_id           = aws_apigatewayv2_api.http.id
  name             = "cognito-jwt"
  authorizer_type  = "JWT"
  identity_sources = ["$request.header.Authorization"]

  jwt_configuration {
    audience = [aws_cognito_user_pool_client.app.id]
    issuer   = "https://cognito-idp.${data.aws_region.current.name}.amazonaws.com/${aws_cognito_user_pool.users.id}"
  }
}

resource "aws_apigatewayv2_integration" "api" {
  api_id                 = aws_apigatewayv2_api.http.id
  integration_type       = "AWS_PROXY"
  integration_uri        = aws_lambda_function.api.invoke_arn
  payload_format_version = "2.0"
  timeout_milliseconds   = 15000
}

resource "aws_apigatewayv2_route" "health" {
  api_id    = aws_apigatewayv2_api.http.id
  route_key = "GET /api/health"
  target    = "integrations/${aws_apigatewayv2_integration.api.id}"
}

# OPTIONS için route tanımlanmaz: CORS preflight isteklerini API Gateway kendisi yanıtlar
# (ANY + JWT authorizer preflight'ı 401 ile reddederdi).
resource "aws_apigatewayv2_route" "api" {
  for_each           = toset(["GET", "POST", "PUT", "PATCH", "DELETE"])
  api_id             = aws_apigatewayv2_api.http.id
  route_key          = "${each.key} /api/{proxy+}"
  target             = "integrations/${aws_apigatewayv2_integration.api.id}"
  authorization_type = "JWT"
  authorizer_id      = aws_apigatewayv2_authorizer.cognito.id
}

resource "aws_apigatewayv2_stage" "default" {
  api_id      = aws_apigatewayv2_api.http.id
  name        = "$default"
  auto_deploy = true

  default_route_settings {
    throttling_burst_limit = 50
    throttling_rate_limit  = 25
  }

  access_log_settings {
    destination_arn = aws_cloudwatch_log_group.api_gateway.arn
    format = jsonencode({
      requestId = "$context.requestId"
      routeKey  = "$context.routeKey"
      status    = "$context.status"
      latencyMs = "$context.responseLatency"
      error     = "$context.authorizer.error"
    })
  }
}

resource "aws_lambda_permission" "api_gateway" {
  statement_id  = "AllowHttpApiInvoke"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.api.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.http.execution_arn}/*/*"
}

output "api_url" {
  value = aws_apigatewayv2_api.http.api_endpoint
}

output "api_lambda_name" {
  value = aws_lambda_function.api.function_name
}
