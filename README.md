# NUX Social Media

Loja responsiva com busca, sacola, categorias, carrosséis, encomendas pelo WhatsApp e painel administrativo.

## Implantação na Vercel

1. Importe este repositório do GitHub na Vercel. Use a raiz do projeto e o preset Other. O arquivo vercel.json define o diretório estático e as rotas da API.
2. Crie ou selecione um projeto Supabase. No SQL Editor, execute supabase/setup.sql para criar a tabela de catálogo e o bucket privado de imagens.
3. Em Authentication > Users, crie o usuário administrador com e-mail e senha.
4. Configure as variáveis de ambiente na Vercel, conforme .env.example:
   - SUPABASE_URL: URL do projeto.
   - SUPABASE_PUBLISHABLE_KEY: chave publishable ou anon.
   - SUPABASE_SERVICE_ROLE_KEY: chave secret ou service_role (somente servidor).
   - ADMIN_EMAIL: e-mail do administrador criado no Supabase Auth.
5. Faça Deploy. Acesse /admin e entre com as credenciais criadas.

O catálogo inicial é incluído no projeto. As mudanças publicadas no painel são armazenadas no Supabase, e novas imagens ficam no Storage. A vitrine continua acessível com os 24 produtos originais se o banco ainda não estiver configurado; o painel exige configuração e login para publicar.

## Estrutura

- dist/client/: interface da loja, painel, estilos, imagens e catálogo inicial.
- api/: Vercel Functions.
- server/: lógica de catálogo, autenticação e upload.
- supabase/setup.sql: estrutura do banco e do Storage.
- worker/, drizzle/, dist/server/: implementação original para Sites/Cloudflare Workers, mantida para referência.

Para editar a interface, trabalhe em dist/client. O painel pode ser acessado em /admin ou /admin.html. A Vercel serve os arquivos estáticos de dist/client e utiliza as funções de api/.
