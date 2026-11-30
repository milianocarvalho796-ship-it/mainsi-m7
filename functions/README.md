# Verificação de perfis

As Cloud Functions são a fonte autoritativa para selos, seguidores e interações. O cliente só pode ler perfis/contadores; ele não consegue escrever selos nem métricas.

## Inicialização

1. Configure uma credencial Admin segura (`GOOGLE_APPLICATION_CREDENTIALS`) e `GOOGLE_CLOUD_PROJECT`.
2. Antes de publicar as Functions, execute uma vez `npm install` nesta pasta e `npm run backfill:founders`. O script ordena contas existentes por `creationTime`, concede o selo permanente às sete mais antigas, inicializa perfis públicos mínimos e fixa o roster. Uma segunda execução é no-op.
3. Publique as regras e funções a partir da raiz com `firebase deploy --only firestore:rules,functions`.

Não coloque a chave Admin no app nem no repositório. As próximas contas recebem perfil no gatilho de criação; vagas restantes, se houver, são preenchidas até o limite de sete.

## Selos

- **Escarlate Ancestral**: concedido às primeiras sete contas pela criação no Firebase Auth; permanente e não transferível.
- **Dourado Luminescente**: elegível com pelo menos 1.000 seguidores e 10.000 interações únicas em posts de terceiros. Likes, comentários e compartilhamentos contam uma vez por pessoa/tipo/publicação. A elegibilidade é recalculada quando as métricas mudam; o selo some se cair abaixo de qualquer meta.
