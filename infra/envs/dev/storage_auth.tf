# 1. DynamoDB Single-Table
resource "aws_dynamodb_table" "main" {
  name         = "nutfeat-dev"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "PK"
  range_key    = "SK"

  attribute {
    name = "PK"
    type = "S"
  }

  attribute {
    name = "SK"
    type = "S"
  }

  attribute {
    name = "GSI1PK"
    type = "S"
  }

  attribute {
    name = "GSI1SK"
    type = "S"
  }

  global_secondary_index {
    name            = "GSI1"
    hash_key        = "GSI1PK"
    range_key       = "GSI1SK"
    projection_type = "ALL"
  }

  point_in_time_recovery {
    enabled = true
  }
}

# 2. S3 Medya ve Öğün Fotoğrafları Bucket'ı
resource "aws_s3_bucket" "media" {
  bucket = "nutfeat-media-dev-204957732942"
}

resource "aws_s3_bucket_public_access_block" "media" {
  bucket                  = aws_s3_bucket.media.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_cors_configuration" "media" {
  bucket = aws_s3_bucket.media.id

  cors_rule {
    allowed_headers = ["*"]
    allowed_methods = ["GET", "PUT", "POST", "HEAD"]
    allowed_origins = ["*"]
    expose_headers  = ["ETag"]
    max_age_seconds = 3600
  }
}

# 3. Cognito User Pool (Diyetisyen & Danışan Kimlik Doğrulama)
resource "aws_cognito_user_pool" "users" {
  name                     = "nutfeat-dev-users"
  username_attributes      = ["email"]
  auto_verified_attributes = ["email"]

  password_policy {
    minimum_length    = 8
    require_lowercase = true
    require_numbers   = true
    require_symbols   = false
    require_uppercase = true
  }

  schema {
    name                = "role"
    attribute_data_type = "String"
    mutable             = true
    string_attribute_constraints {
      min_length = 1
      max_length = 32
    }
  }

  schema {
    name                = "dietitianId"
    attribute_data_type = "String"
    mutable             = true
    string_attribute_constraints {
      min_length = 1
      max_length = 64
    }
  }

  # Kiracı & danışan izolasyonu için JWT claim'leri (custom:tenantId, custom:clientId).
  # Not: Cognito özel alanları eklendikten sonra silinemez veya değiştirilemez.
  schema {
    name                = "tenantId"
    attribute_data_type = "String"
    mutable             = true
    string_attribute_constraints {
      min_length = 1
      max_length = 64
    }
  }

  schema {
    name                = "clientId"
    attribute_data_type = "String"
    mutable             = true
    string_attribute_constraints {
      min_length = 1
      max_length = 64
    }
  }
}

resource "aws_cognito_user_pool_client" "app" {
  name         = "nutfeat-dev-client"
  user_pool_id = aws_cognito_user_pool.users.id

  explicit_auth_flows = [
    "ALLOW_USER_PASSWORD_AUTH",
    "ALLOW_USER_SRP_AUTH",
    "ALLOW_REFRESH_TOKEN_AUTH"
  ]

  generate_secret = false

  # Güvenlik: kullanıcılar kendi token'larıyla yalnızca güvenli profil alanlarını yazabilir.
  # custom:role, custom:tenantId, custom:clientId, custom:dietitianId yalnızca Admin API (backend) ile yazılır.
  write_attributes = [
    "name",
    "phone_number",
    "picture",
  ]

  read_attributes = [
    "email",
    "email_verified",
    "name",
    "phone_number",
    "phone_number_verified",
    "picture",
    "custom:role",
    "custom:tenantId",
    "custom:clientId",
    "custom:dietitianId",
  ]
}

# Çıktılar (API ve Frontend .env dosyaları için)
output "dynamodb_table_name" {
  value = aws_dynamodb_table.main.name
}

output "media_bucket_name" {
  value = aws_s3_bucket.media.bucket
}

output "cognito_user_pool_id" {
  value = aws_cognito_user_pool.users.id
}

output "cognito_client_id" {
  value = aws_cognito_user_pool_client.app.id
}
