# EM Coach IA — V32.1 (candidata)

## Escopo
Assistente de cenários genéricos, exclusivo do treinador. Sem prontuário, nome, fotos, anamnese, condições de saúde ou texto livre. Não acessa dados de alunos, não publica fichas e não prescreve dieta. A análise local da V32 continua independente.

## Ativação (não realizada)
1. Revisar os testes e aplicar sql/v32-em-ai-quota.sql somente ao ambiente de teste autorizado. Validar RLS, permissões de execução e concorrência (10 chamadas diárias por treinador).
2. Publicar a Edge Function em-coach com verificação JWT habilitada; a função ainda valida a sessão e o RPC is_coach no servidor.
3. No painel de segredos da Edge Function configurar OPENAI_API_KEY (chave de projeto com limite de utilização), EM_AI_MODEL (modelo disponível com Structured Outputs), EM_AI_ALLOWED_ORIGINS (origens HTTPS exatas separadas por vírgula). Não colocar segredos no GitHub ou navegador.
4. Definir EM_AI_ENABLED=true apenas após a validação. Para desligar, alterar para false. A integração usa a API OpenAI, com cobrança separada do ChatGPT.
5. Testar login como treinador, login como aluno, origem incorreta, limite diário, erros do fornecedor e respostas em Android e desktop. Testar com cenário sintético, sem dados reais.

## Privacidade e limites
A requisição ao fornecedor contém apenas cenário estruturado genérico; não inclui token Supabase, identificador de treinador, ou segredo de serviço. store=false não significa garantia de retenção zero. O servidor guarda apenas contagem de uso por treinador/dia; não guarda o conteúdo das consultas. O resultado é rascunho e deve ser revisado. O controle diário é conservador e conta tentativas autorizadas, inclusive falhas posteriores. Não ativar para alunos sem projeto separado de permissões e privacidade.

## Referências
- https://supabase.com/docs/guides/functions/auth
- https://supabase.com/docs/guides/functions/secrets
- https://developers.openai.com/api/docs/guides/structured-outputs?api-mode=responses

## V32.2 — especialização EM Squad
Sete tarefas fechadas: divisão semanal, progressão, revisão de bloco, deload, biomecânica/substituições, métodos avançados e recuperação. A versão EM-32.2 acompanha a resposta; suas convenções são derivadas de recursos já existentes no Gym Club e precisam de aprovação do treinador antes de serem tratadas como metodologia oficial. O guia local é independente do fornecedor externo. Nenhum registro de aluno é usado nesta etapa. As sugestões podem ser copiadas manualmente para revisão; não há publicação automática.

## V33.0 — candidata de integração
- EM Lab: cinco referências bibliográficas verificadas em 15/12/2026 (ACSM 2026, Robinson 2024, Refalo 2023, ISSN 2017, IOC 2023). Três fontes de treinamento alimentam contexto fechado do assistente; referências de nutrição ficam locais. Não é RAG de textos completos nem verificação automática de cada afirmação.
- Comparação biomecânica qualitativa de dez movimentos. Sem mensuração de torque, ativação ou inferência clínica.
- Preferências de apresentação/uso de técnicas salvas localmente por treinador e enviadas como opções fechadas, sem identificador pessoal.
- Motor de fichas existente recebe configuração genérica temporária (cinco minutos), apenas para hipertrofia em academia e quatro focos suportados. Nenhuma resposta textual da IA é convertida automaticamente em ficha. Avaliação e confirmação continuam obrigatórias.
- Guia nutricional educacional e evolução integrada locais. Sem consulta externa de dados de alunos, IA nutricional individualizada ou chat livre; consultas guiadas independentes e nova consulta de revisão.
- Gate de lançamento: testes automatizados, ambiente de homologação com função e quota aplicadas, chave restrita e orçamento configurados, verificação de permissões reais, testes de navegador Android/desktop, teste com cenário sintético, aprovação explícita da metodologia e plano de rollback. Não aplicar migração ou publicar produção sem cumprir os gates. A assinatura ChatGPT não inclui cobrança de API.
