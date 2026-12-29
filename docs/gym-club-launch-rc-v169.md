# Gym Club — candidata de lançamento V169

## Gate de lançamento

1. Regressão Node integral + Chromium sintético com contas isoladas de treinador/aluno em 393px e 1440px e ficha offline criptografada.
2. Produção: confirmar versão do shell e da área de treino, login, navegação, recuperação de senha por conta de teste autorizada.
3. Piloto de sete dias com 3–5 alunos reais escolhidos pelo treinador, sem envio automático de convites ou criação de contas. Publicar fichas individualmente revisadas; coletar erros e feedback consentido. Verificar pelo menos um ciclo de prescrição, registro, feedback/renovação, vídeo, nutrição quando autorizada e modo offline.
4. Não declarar lançamento comercial concluído antes da revisão do piloto. Não atribuir um programa automaticamente a contas existentes.

## Verificações observadas em 28/12/2026

- Produção anterior V168. Banco Supabase ACTIVE_HEALTHY; advisor de saúde não apontou lints.
- 19 perfis de aluno; a consulta agregada retornou 0 fichas e 0 sessões de musculação no momento. Isso não significa que o desafio ou Play estejam vazios.
- Catálogo: 181 exercícios, todos com instruções escritas; 1 caminho de vídeo próprio e 180 correspondências na biblioteca provisória. Nenhuma imagem de capa cadastrada. Link/idioma e execução dos vídeos externos ainda necessitam revisão em reprodução real, e vídeos podem ser removidos ou impedir incorporação. Não usar busca de exercícios aberta ao aluno.
- Play: 15 aulas e 3 programas publicados no banco, além de guias e referências existentes. Preservados desafio, Play, alimentação, consentimento e autorização profissional.
- RLS habilitada em todas as 46 tabelas públicas observadas. Revisão das políticas de fichas/sessões mostrou proteção de propriedade e restrições adicionais. RPCs privilegiadas revisadas por definição: guardas de membro/treinador/usuário em funções pertinentes. Não equivale a um pentest.
- Avisos do advisor: extensão pg_net no schema public, execução intencional de 11 funções SECURITY DEFINER por usuários autenticados (revisão das guardas realizada, testes autenticados pendentes), proteção de senhas vazadas desabilitada; quatro tabelas internas com RLS e sem política cliente (não abrir acesso indiscriminadamente). Revisar configurações no painel antes de expansão. Ver https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection e https://supabase.com/docs/guides/database/database-linter?lint=0029_authenticated_security_definer_function_executable.
- Alteração verificada da política restritiva gc_session_active_program: data da **execução** deve estar na vigência da ficha, em Brasília, e não pode ser futura (tolerância de relógio até cinco minutos no mesmo dia). Mantidas as duas políticas permissivas de titularidade/treinador. Cinco casos sintéticos SQL confirmaram a regra; nenhum aluno, ficha ou sessão foi inserido ou modificado.
- Onboarding e voz existentes foram preservados. Não afirmar clonagem de voz nem teste em iPhone físico sem evidência.

## Recuperação

- A versão anterior é a V168. Preservar o commit anterior ao release e os pacotes offline criptografados; não limpar localStorage de fichas pendentes. Se regressão de interface, reverter apenas o commit de código do release e deixar a restrição temporal corrigida, salvo evidência de problema nessa regra. 
- Para revisar a alteração de banco: nome da migração gc_v169_validate_session_recording_date_for_offline_sync; ALTER POLICY existente, nenhuma tabela ou dado de usuário alterados.
- Se uma publicação falhar, a automação não deve acionar Cloudflare antes dos testes passarem.

## V170 — estabilização da candidata

- Aluno: status de registros aguardando sincronização, recuperação manual da fila, sem exposição de dados de outra conta; instruções do exercício permanecem disponíveis se o vídeo externo falhar.
- Play: estado de recuperação do vídeo, tentativa manual e acesso à fonte. Referências seguem provisórias; não há confirmação de áudio/exibição de todos os vídeos.
- Testes unitários: 279, sem falhas. A publicação depende também das verificações de navegação no celular e desktop e da ficha cardio offline.
- A liberação técnica não substitui o piloto de sete dias com alunos reais, a conferência audiovisual e os testes de acesso autenticado real.
