terraform {
  required_version = ">= 1.6.0"

  backend "s3" {
    bucket  = "nutfeat-tfstate-dev-204957732942"
    key     = "dev/terraform.tfstate"
    region  = "eu-north-1"
    profile = "nutfeat"
    encrypt = true
  }

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

provider "aws" {
  region  = "eu-north-1"
  profile = "nutfeat"

  default_tags {
    tags = {
      Project     = "NutFeat"
      Environment = "dev"
      ManagedBy   = "Terraform"
    }
  }
}
