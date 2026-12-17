## MODIFIED Requirements

### Requirement: Funcionamento offline
Com a página carregada, as ferramentas SHALL funcionar sem internet. O OCR SHALL
precisar de conexão só no primeiro uso, e o site SHALL informar isso.

#### Scenario: Internet desligada na tela inicial
- **WHEN** o usuário abre a tela inicial, espera o carregamento e desliga a internet
- **THEN** converter, organizar, editar e proteger PDFs SHALL funcionar

## ADDED Requirements

### Requirement: Câmera só em uso
O sistema SHALL desligar a câmera quando o usuário sai da ferramenta de foto.

#### Scenario: Sair com a câmera aberta
- **WHEN** o usuário abre a câmera e vai para outra tela
- **THEN** a câmera SHALL ser desligada
