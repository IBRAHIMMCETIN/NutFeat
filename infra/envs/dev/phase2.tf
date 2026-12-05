# Faz 2 — Super Admin paneli için Cognito grubu.
# Grup üyeleri API'de PLATFORM_ADMIN yetkisi alır (bkz. apps/api/src/shared/auth/authenticate.ts).
# Üye ekleme bilinçli olarak Terraform dışında, elle yapılır:
#   aws cognito-idp admin-add-user-to-group --user-pool-id <pool> --username <e-posta> --group-name SUPER_ADMIN

resource "aws_cognito_user_group" "super_admin" {
  name         = "SUPER_ADMIN"
  user_pool_id = aws_cognito_user_pool.users.id
  description  = "NutFeat platform yöneticileri (diyetisyen, katalog ve sistem özeti yönetimi)"
  precedence   = 0
}
