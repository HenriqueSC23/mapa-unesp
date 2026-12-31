-- Reforça as tabelas administrativas sem conceder novos acessos.
-- As funções SECURITY DEFINER continuam sob o proprietário do banco.
alter table app_privado.revisores enable row level security;
alter table supabase_migrations.schema_migrations enable row level security;
