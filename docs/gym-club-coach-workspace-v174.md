# Gym Club — revisão integral, etapa 1: Central e montagem de treinos
Base: 2b216901c60acce042d99c6c82adc6cfeb99415b (V173, Alunos Marsala). A branch principal `main` não contém a versão pública atual; a publicação Cloudflare é acionada por `v6-training`. Esta proposta é isolada, sem deploy nem alteração de banco.

## Entregue nesta etapa

- Central do treinador com quatro indicadores de fichas: total de alunos, com ficha ativa, ficha a vencer em sete dias e sem ficha ativa. As consultas são exclusivamente de leitura, paginadas com verificação de integridade. Se a leitura falhar, os números ficam indisponíveis (sem inventar zeros).
- Indicadores abrem o filtro correspondente na aba Alunos; pesquisa anterior é limpa. Acesso direto à montagem de treino, atendimentos e biblioteca.
- Montagem de treino: dados da ficha reunidos, campos manuais em uma grade responsiva com busca antes da seleção, atalhos de seção e área de publicação com status do rascunho.
- Mantidos: algoritmo de prescrição, modelos, renovação, validação de datas, confirmação de publicação, aluno vinculado, armazenamento local e gravação existente. Sem mudanças nas permissões, banco, login, identidade ou interface do aluno.

## Validação e continuidade
- Regressão local: a cópia recuperada pelo conector não contém os ativos binários do repositório (narrações e foto). O teste local base falha nos três testes que abrem esses ativos; esses arquivos permanecem intactos na árvore GitHub.
- O executável Chromium local não está instalado; a validação de navegador é prevista na automação separada da branch (sem deploy), com contas sintéticas e sem comunicação com o Supabase.
- Após CI e revisão visual, seguir: Alunos e perfil (filtros e navegação), exercícios (busca/cobertura), execução e histórico do treino, avaliações e anamnese, feedbacks/check-ins, gestão, nutrição e experiência da aluna. Cada etapa deve preservar contratos e dados e ser testada em computador e celular.
- Critérios do piloto real da V173 continuam pendentes. Não confundir validação sintética com homologação real.
