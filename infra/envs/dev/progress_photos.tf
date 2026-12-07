# KVKK uyumlu vücut gelişim fotoğrafları (Önden / Yandan / Arkadan).
# Mevcut private medya bucket'ı yeniden kullanılır; fotoğraflar ayrı bir önek altındadır:
#   progress-photos/{dietitianId=tenantId}/{clientId}/{date}_{angle}_{uuid}.jpg
# - Public erişim storage_auth.tf'teki public access block ile tamamen kapalıdır.
# - Bucket varsayılan şifrelemesi SSE-S3 (AES256); bu önekte ayrıca SSE başlığı olmayan PUT reddedilir.
# - Yalnızca HTTPS (aws:SecureTransport) kabul edilir.
# - Lambda rolü bu öneke presigned PUT/GET imzalar, tekli/toplu kalıcı siler (unutulma hakkı).

locals {
  progress_photos_prefix = "progress-photos"
}

data "aws_iam_policy_document" "media_bucket" {
  statement {
    sid     = "DenyInsecureTransport"
    effect  = "Deny"
    actions = ["s3:*"]
    resources = [
      aws_s3_bucket.media.arn,
      "${aws_s3_bucket.media.arn}/*",
    ]
    principals {
      type        = "*"
      identifiers = ["*"]
    }
    condition {
      test     = "Bool"
      variable = "aws:SecureTransport"
      values   = ["false"]
    }
  }

  # SSE-S3 (AES256) başlığı olmayan (veya SSE-C/KMS isteyen) gelişim fotoğrafı yüklemeleri reddedilir.
  statement {
    sid       = "DenyUnencryptedProgressPhotoUploads"
    effect    = "Deny"
    actions   = ["s3:PutObject"]
    resources = ["${aws_s3_bucket.media.arn}/${local.progress_photos_prefix}/*"]
    principals {
      type        = "*"
      identifiers = ["*"]
    }
    condition {
      test     = "StringNotEquals"
      variable = "s3:x-amz-server-side-encryption"
      values   = ["AES256"]
    }
  }
}

resource "aws_s3_bucket_policy" "media" {
  bucket = aws_s3_bucket.media.id
  policy = data.aws_iam_policy_document.media_bucket.json

  # Public access block önce uygulanmış olmalı (yalnızca Deny içeren politika public sayılmaz).
  depends_on = [aws_s3_bucket_public_access_block.media]
}

data "aws_iam_policy_document" "api_lambda_progress_photos" {
  statement {
    sid       = "ProgressPhotoObjects"
    actions   = ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"]
    resources = ["${aws_s3_bucket.media.arn}/${local.progress_photos_prefix}/*"]
  }

  # Rıza geri çekildiğinde danışan önekindeki yetim dosyalar dahil tümü listelenip silinir.
  statement {
    sid       = "ProgressPhotoPrefixList"
    actions   = ["s3:ListBucket"]
    resources = [aws_s3_bucket.media.arn]
    condition {
      test     = "StringLike"
      variable = "s3:prefix"
      values   = ["${local.progress_photos_prefix}/*"]
    }
  }
}

resource "aws_iam_role_policy" "api_lambda_progress_photos" {
  name   = "${local.api_name}-progress-photos"
  role   = aws_iam_role.api_lambda.id
  policy = data.aws_iam_policy_document.api_lambda_progress_photos.json
}
