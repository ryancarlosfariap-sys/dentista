# Delicatta — demonstração conceitual

Site estático com editor de textos e fotos por painel administrativo.

## Configuração necessária no Cloudflare Pages

1. Projeto conectado ao GitHub, branch `main`, build command vazio e output directory `.`.
2. D1 database chamado `dentista-content`, vinculado ao Pages Functions com binding `DB`.
3. R2 bucket chamado `dentista-images`, vinculado com binding `IMAGES`.
4. Em Pages > Settings > Variables and Secrets, adicione:
   - `ADMIN_PASSWORD`: senha forte, exclusiva, não reutilizada e não compartilhada em conversas.
   - `AUTH_SECRET`: valor aleatório longo, com pelo menos 32 bytes.
5. Faça um novo deploy depois de configurar bindings e secrets.

A API em `functions/api/[[path]].js` protege o painel com cookie HttpOnly assinado e armazena textos no D1 e fotos no R2. Nenhuma senha deve ser incluída no HTML, JavaScript público ou GitHub.

A tabela D1 é criada automaticamente na primeira chamada. O SQL em `migrations/0001_site_content.sql` também pode ser aplicado manualmente.

Digitar `000` na busca abre somente a tela de login. O atalho não autentica ninguém.
