# NUX Social Media

Loja responsiva de modelos de artes com categorias, carrosséis de packs, busca, sacola e encomendas pelo WhatsApp. Painel administrativo em /admin.

## Estrutura

- `dist/client/`: interface da loja, painel, estilos e imagens.
- `worker/index.js`: API e controle de acesso do painel.
- `dist/server/index.js`: Worker compilado, com catálogo inicial.
- `dist/server/default-catalog.json`: catálogo inicial de 24 produtos.
- `drizzle/0000_catalog.sql`: criação da tabela de catálogo.

## Implantação

O projeto foi desenvolvido para Sites com Cloudflare Workers, D1 e R2. Configure a vinculação de assets estáticos como ASSETS (diretório dist/client), o banco D1 como DB e o bucket R2 como BUCKET. Aplique a migração SQL antes de iniciar. Configure ADMIN_EMAIL como segredo com o e-mail do administrador.

O controle de acesso original depende de identidade autenticada fornecida pelo gateway Sites. Para hospedar em outro serviço, implemente autenticação server-side confiável e substitua a leitura do cabeçalho de identidade no Worker. Não exponha o Worker em um ambiente que aceite cabeçalhos de identidade fornecidos diretamente pelo cliente.

Para gerar o Worker a partir do código-fonte, execute `python3 worker/build.py`. Para abrir somente a interface demonstrativa em desenvolvimento, sirva `dist/client` em um servidor HTTP. As alterações do painel precisam dos serviços de backend configurados.

A versão neste repositório inclui as artes e o catálogo inicial presentes no código; as alterações realizadas depois pelo painel ficam no banco do ambiente hospedado.
