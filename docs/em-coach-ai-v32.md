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

## Homologação — 15/12/2026
- Testes de unidade e integração aprovados no commit 3af6065 e na execução 49489084373 antes da etapa de navegador.
- Projeto Supabase único; nenhuma branch de homologação existente. A criação requer aprovação de US$ 0,01344/h (valor retornado pelo serviço; não criada nesta etapa).
- Em produção, inspeção somente leitura de RLS confirmou políticas restritivas gc_plan_scheduled_release e gc_session_active_program, combinadas com as permissivas de propriedade/treinador. Simulação transacional somente leitura de papéis autenticados aluno/treinador passou; zero fichas e sessões no momento da consulta impedem teste não vazio de isolamento dessas tabelas. Nenhum dado pessoal retornado ou modificado.
- Advisor: quatro avisos (RLS sem policy, extensão public, função security definer executável por autenticados, proteção de senha vazada). Revisar por objeto antes do lançamento; não remover funções indiscriminadamente.
- Browser smoke sintético com Chromium, 393x852 e 1440x900, sem acesso a conta real ou API externa. Execução inicial bloqueada por incompatibilidade Ubuntu 26.04/Playwright; runner fixado em Ubuntu 24.04. O resultado precisa ser conferido.
- Função em-coach ainda não publicada e tabela de quota ainda não aplicada; segredos não configurados/verificados. Não mesclar PR 18 ou lançar Cloudflare antes da homologação. Cloudflare V6 anterior teve deploy bem-sucedido (run 49447380780).

## V33 Free — decisão de lançamento sem custo adicional
O treinador recusou a criação de ambiente de homologação pago e não autorizou consumo de API com cobrança. Não criar branch Supabase, aplicar quota de IA, publicar Edge Function de IA ou configurar chave de fornecedor. O assistente passa a usar sete consultas locais por regras, sem modelo generativo, sem chamadas externas e sem limite de consultas imposto pelo aplicativo. O motor de fichas editáveis e EM Lab permanecem disponíveis. A interface externa fica desativada por padrão; habilitação somente em fixture de teste com respostas fictícias. A infraestrutura anterior e o banco não foram alterados. Limites dos planos existentes de hospedagem/banco continuam aplicáveis. Testes de navegador anteriores aprovados em 393x852 e 1440x900, com dados sintéticos; novos testes verificam o modo gratuito. Homologação completa com contas reais continua pendente, não usar dados de alunos para simular produção.

## EM Science — ampliação científica V33 Free
13 referências adicionais com área, desenho, link, resumo e limitação: IUSCA/Schoenfeld 2021, volume 2017, frequência 2019, Pelland 2026, ISSN timing 2017, Schoenfeld proteína timing 2013, JAMA 2024, ACSM/AND/DC 2016, Hargreaves/Spriet 2020 e 2018, ISSN creatina e proteína 2017, IOC REDs 2023. Biblioteca de consulta do treinador e biblioteca filtrada na nutrição. O motor local incorpora critérios de volume, frequência e contagem fracionada. Referências não substituem avaliação nem são revisão exaustiva, e estudos mecanísticos não são prescrição clínica. Mantém API externa desativada e nenhuma nova contratação.

## V40 — integração científica local (candidata, 15/12/2026)
- V33.1: refinamento de foco, leitura, quebra de texto e botões nas telas científicas; não é redesign integral. Sem publicação de produção nesta etapa.
- V34: revisão de distribuição direta e ponderada, frequência, músculos não classificados e dias sobrepostos. Referência de Schoenfeld/IUSCA sem impor metas universais.
- V35: horários das refeições em relação ao início do treino (inclusive rotinas que cruzam meia-noite), cobertura de nutrientes e cálculo de disponibilidade energética somente no fluxo profissional ativo. Sem diagnóstico, limiar automático ou alteração alimentar.
- V36–39: execução comparável baseada em snapshots, identificação de registros insuficientes, filas de revisão por treinador e navegação individual. Não cruza automaticamente dados nutricionais privados nem atribui causalidade à recuperação ou alimentação; não automatiza mensagens ou contratos.
- V40: módulo integrado e testes sintéticos de regressão e interface. Mantém modo local gratuito, API externa desligada e sem novas migrações ou serviços pagos. Liberação depende de validação autenticada real, verificação das políticas e teste de produção/rollback. Nenhuma promessa de custo zero fora das franquias existentes.
