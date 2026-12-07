# EM Squad Training — Fundação

Escopo exclusivo: treinamento, gestão de atletas, prescrição, biblioteca, periodização, execução, avaliação física, desempenho e IA assistiva sob aprovação do treinador. Nutrição, medicina e psicologia ficam fora desta fase. Preservar o Gym Rat existente e suas regras.

## Auditoria inicial
- training/index.html concentra CSS, interface e lógica Supabase; separar incrementalmente sem alterar comportamento.
- app.js concentra funcionalidades legadas do desafio; preservar contratos existentes.
- Fluxo Cloudflare V6 dispara apenas em v6-training; manter foundation isolada.
- Verificar RLS, permissões de storage, autorização de treinador e isolamento de atletas antes de qualquer migração.

## Critérios de liberação
- Login treinador/atleta, recuperação de senha, perfil e recorte de foto.
- Prescrição ABC/ABCD/ABCDE/ABCDEF/ABC 2x e personalizada; salvar, editar e executar.
- Testes de isolamento de dados, check-ins, ranking e metas existentes.
- Testes mobile e desktop; sem alterações de produção antes de validação.
- IA futura: sugestões revisáveis, sem publicação autônoma; não enviar dados pessoais a provedores sem controles adequados.

## Ordem
1. Inventário e testes de regressão.
2. Extração de estilos e módulos sem mudança funcional.
3. Prescrição e execução de treino.
4. Periodização e desempenho.
5. IA assistiva.


## Cloudflare preview

Preview deployment target: gym-rat-preview; production branch for this separate Worker: em-squad-foundation. Authenticated acceptance tests remain pending.
