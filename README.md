# mainsi-m7

## Firebase environment

Copy `.env.example` to `.env` and set the Firebase configuration values before
starting Expo. Configure the same `EXPO_PUBLIC_FIREBASE_*` variables in EAS
build environments when building outside a local development machine.

`EXPO_PUBLIC_*` values are embedded in the client bundle and are not secrets.
Firebase API keys identify the project; protect Firebase services with
appropriate API restrictions, authentication, and security rules.

## Source layout

- `src/components/`: reusable interface components
- `src/screens/`: application screens
- `src/navigation/`: navigation structure
- `src/services/`: Firebase integrations, persistence adapters, and profile progression
- `src/theme/`: visual theme and provider
- `src/utils/`: shared helpers

## Interface visual

O tema escuro usa superfícies em camadas sobre um fundo grafite profundo,
com painéis de vidro desfocado e bordas translúcidas. A barra de navegação é
flutuante e usa vidro desfocado; controles, avatares e microinterações usam
Reanimated, compatível com a versão instalada pelo Expo SDK do projeto.

## Personalização e consentimento

O M7 guarda paleta, estilo de cabeçalho, navegação e restantes preferências
visuais localmente com AsyncStorage. O primeiro fluxo de autenticação exige
aceite explícito da versão atual dos Termos de Uso e do resumo de privacidade.
Antes de publicar, o operador deve completar os dados do responsável pelo
tratamento, contato, bases legais, retenção e transferências internacionais,
além de obter revisão jurídica adequada à LGPD.

## Firebase security rules

`firebase.json` aponta para regras Firestore/Storage fechadas por padrão. O
acesso a `rooms/{roomId}` e aos respetivos anexos exige autenticação e um
documento de sala com `memberUids` contendo o UID do utilizador. Os clientes
não podem criar nem alterar a lista de membros; provisiona as salas por uma
origem confiável com privilégios administrativos. Mensagens só podem ser
criadas pelo próprio remetente e anexos estão limitados a 10 MB.

Publique as regras com Firebase CLI no projeto configurado. As regras não
substituem controlos contra abuso, políticas de retenção ou criptografia ponta
a ponta; o chat atual não oferece criptografia ponta a ponta.