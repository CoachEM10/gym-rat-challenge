# Gym Club — V171, V172 e preparação V173 (29/12/2026)

Esta entrega é uma candidata para beta, não um anúncio de estreia comercial.

## V171 — revisão
- 181 entradas no banco, 181 instruções, um vídeo próprio e 180 exercícios cobertos por referência quando não possuem mídia própria. As 181 referências do catálogo e suas alternativas foram pesquisadas por página e/ou título/canal; 82 entradas principais têm título localizado e 99 ainda não confirmado. Ausência em busca não prova indisponibilidade.
- 15 substituições de referências principais de exercícios por vídeos encontrados em pesquisa, preservando variante e equipamento; ver gc-video-audit-v171.json. Externos ainda são provisórios: metadados não confirmam reprodução, áudio, idioma falado nem demonstração técnica integral.
- 34 referências do Play pesquisadas; 11 títulos localizados, inclusive substituição de uma aula de bike avançada por título em português. As 15 aulas e 3 programas publicados no banco são conteúdos guiados (as aulas cadastradas têm video_kind=none), além da seção de referências externas. Não foram modificados os itens do banco nem enviados vídeos de terceiros.
- O professor pode registrar a conferência ou marcar problema em cada vídeo principal. A revisão acompanha a identidade da fonte: troca de vídeo invalida a revisão antiga. O aluno não tem biblioteca de busca. O player oferece nova tentativa, fallback e instruções da ficha.
- Login: mensagens de erro compreensíveis no próprio formulário, atributos de acessibilidade, validação de e-mail e retorno de recuperação sem confirmar existência de conta. Não foram enviados e-mails reais nem trocadas senhas.
- Banco saudável. Duas novas tabelas privadas para revisão e piloto com RLS e política de dono/treinador; sem SELECT para anon. Teste SQL com identidade não cadastrada: zero linhas protegidas. Teste com identidade de estudante: leitura conforme papel, gravação negada nas duas novas tabelas. Teste de gravação/leitura pelo treinador em subtransação revertida: zero linhas de piloto e revisão persistidas. 48 tabelas públicas com RLS após mudança. Avisos remanescentes: proteção de senhas vazadas desativada, extensão pg_net no public, 11 RPCs SECURITY DEFINER de uso intencional por autenticados; quatro tabelas internas bloqueadas sem políticas cliente. Não alterar configurações pagas ou revogar RPCs sem testes de compatibilidade. https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection e https://supabase.com/docs/guides/database/database-linter?lint=0029_authenticated_security_definer_function_executable.

## V172 — experiência
- Aba ativa também quando o aluno entra em uma seção do menu Mais. Transição curta, sem animação com preferência por movimento reduzido.
- Guia já existente acessível na Central pelo botão Como usar; progressão e rótulos explícitos. Voz guia existente mantida: narração por IA temporária, não clone da voz do treinador.
- Identidade, Play, desafio, treino, nutrição, prescrições e dados existentes preservados.

## V173 — piloto e divulgação
- Gestão > Preparação de lançamento: seleção de cinco alunos, sugestão apenas entre fichas vigentes, consentimento explícito, acompanhamento de sete dias em Brasília a partir da data de início. Não muda permissões, não envia mensagens nem monta treino automaticamente. Sem registros, a interface não declara sucesso.
- No momento da auditoria, 19 perfis de aluno, 0 fichas, 0 sessões de musculação. Nenhum participante foi inscrito, porque não há fichas vigentes e o consentimento precisa ser real.
- Textos prontos de convite e anúncio, tutorial resumido, artes PNG geradas no aparelho (Stories 1080×1920 e Feed 1080×1350) com identidade Gym Club. Não publicar antes da revisão e aceite do professor.
- 284 testes de regressão locais aprovados; deploy depende também dos testes de browser sintéticos na automação Cloudflare.

## V174 — critério de aprovação
Sete dias completos de uso por cinco alunos reais com registro, feedback revisado, validação dos vídeos usados, teste real de acesso/e-mail e decisão do treinador sobre avisos de segurança. Não liberar uma campanha comercial automática apenas por passar testes sintéticos.

## Verificação após publicação

- V173 pública confirmada (meta 17300 e app.js?v=club-17300). CI: 284/284 testes, navegação professor/aluno, tutorial, menu ativo, Play, desafio, formulário de recuperação sintético, piloto e revisão em 393 e 1440 px, PNG Stories e ficha cardio offline.
- A inspeção do armazenamento encontrou 0 objetos no bucket gr6-exercise-videos e um vínculo órfão em Abdução de quadril na polia. O vínculo foi arquivado em gc_private.gc_release_video_recovery, com RLS e sem acessos anon/authenticated, e somente o apontamento inexistente foi removido da ficha. A referência externa exata já estava disponível; 181/181 exercícios continuam com instruções e referência no catálogo. Não houve exclusão de arquivo nem alteração de ficha de aluno. 0 imagens offline cadastradas.
- Nenhum piloto ou revisão humana gravados. A versão de produção está tecnicamente disponível; V174 permanece condicionada a uso humano real e conferência final.
