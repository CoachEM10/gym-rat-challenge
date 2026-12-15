# Gym Club — ciclo V41 a V50 Free
## Objetivo
Reduzir trabalho repetitivo do treinador e manter a interface rápida. O lote de versões é uma forma de organizar entregas, não dez instalações simultâneas.
## Entregas e escopo
| Versão | Meta | Estado neste lote |
|---|---|---|
| 41 | Estação premium de prescrição | Painel compacto e responsivo integrado |
| 42 | Inteligência local gratuita | Regras locais existentes; sem modelo generativo instalado |
| 43 | Nutrição científica | Biblioteca e análise V40 mantidas; ampliação temática posterior |
| 44 | Treino avançado | Resumo de séries da semana padrão e acesso rápido à análise científica |
| 45 | Desempenho integrado | Ferramentas V40 mantidas; sem cruzamento novo de dados privados |
| 46 | Prescrição inteligente | Renovação da mesma ficha/aluno sem cargas antigas, busca por acentos, filtro de treino |
| 47 | Readiness | Check-in existente; formulário pré-treino adicional pendente |
| 48 | Body Analytics | Avaliação existente; padronização adicional pendente |
| 49 | Exercise Lab | Biblioteca existente; busca por nome, músculo e equipamento melhorada |
| 50 | Nutrition Advanced / estação integrada | Revisão em massa respeita séries individuais, desfazer limitado a operações EM; biblioteca nutricional ampliada pendente |
## Desempenho
Um módulo JS local, sem biblioteca adicional, sem chamadas ao banco, resumo de sete dias, análise científica detalhada só quando aberta, seleção de até 30 fichas anteriores do aluno, histórico de até 10 operações locais descartado quando o rascunho muda fora delas. Nenhuma publicação automática; filtros não alteram dados. Não é medição de latência em dispositivos reais. Não usar modelos generativos locais sem avaliação de memória e bateria.
## Lançamento
V40: PR 18 mesclado em 4bdf30787b992b75b2f3f156963e5d027ddec5ae. Workflow Cloudflare 49494479631 concluiu com sucesso o disparo do deploy hook; a conclusão do build/URL público e a sessão real ainda precisam ser verificadas. Backup do código: backup-v25-1-before-v40. Sem mudanças no banco ou novas contratações.
V50: candidata separada. Testes unitários, regressão, interface real com perfis simulados e revisão autenticada antes de mesclar. Não habilitar API paga, criar infraestrutura paga ou alterar banco sem autorização. Verificar desempenho em Android real e computador antes de afirmar ganho de velocidade.

## Ajuste de usabilidade solicitado pelo treinador
Entrada direta Montar treino na central. Selecionar aluno abre o motor de hipertrofia; quatro controles principais, revisão profissional obrigatória, geração e prévia por dia. Calendário/equipamentos, equivalências, critérios científicos, opções manuais e análise avançada recolhidos. Equipamentos e seletores de equivalência são construídos somente ao abrir ou quando faltarem exercícios; ausência de equivalência e erros de auditoria bloqueiam o carregamento. O rascunho ainda exige revisão e publicação explícita. Cenário transferido permanece até a seleção do aluno (validade de cinco minutos). Não muda a metodologia, nem ativa IA paga. Teste do fluxo completo usa catálogo sintético; não é sessão real nem medição de desempenho físico.

## Prioridades múltiplas
Menu recolhível com seleção de glúteos, quadríceps, posteriores, dorsais/upper back, ombros, peitoral, bíceps, tríceps e panturrilhas. Geral é exclusivo. Combinações usam base corporal e distribuição por sessões compatíveis, preservando os exercícios escolhidos como prioridade e ajustando séries válidas ao tempo quando possível. Se o tempo mínimo for incompatível ou faltarem equivalências, o rascunho fica bloqueado até revisão. Nenhum ajuste de carga automático. Configurações adicionais: dias específicos da semana e exclusões de exercícios/equipamentos; outras preferências serão acrescentadas somente após definição do treinador.
