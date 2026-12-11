# Roadmap: igualar e superar o iLovePDF (mantendo tudo local)

## Why

O iLovePDF é a referência do mercado, com ~33 ferramentas. Nosso diferencial é
fazer o mesmo **sem enviar os arquivos para a internet**. Este documento compara
o que eles têm com o que já temos e propõe o que adicionar — descartando o que só
funciona enviando o arquivo para um servidor (o que quebraria nossa promessa).

## O que já temos (9)

OCR, Juntar, Organizar (reordenar/girar/excluir/dividir/extrair), Imagens→PDF,
PDF→Imagens, Extrair texto, Marca d'água, Números de página, Compactar.

## What Changes (candidatos, por prioridade)

### P1 — Rápidas e de alto valor (100% local)
- **Girar PDF**: ferramenta dedicada (hoje existe dentro de Organizar).
- **Dividir PDF**: ferramenta dedicada, mais clara (hoje dentro de Organizar).
- **Recortar (crop) PDF**: ajustar margens/área visível das páginas.
- **Foto → PDF (digitalizar)**: usar a câmera do celular para criar um PDF.
  Totalmente local (getUserMedia), ótimo diferencial no mobile.

### P2 — Segurança (reforçam a marca "privado")
- **Proteger com senha (criptografar)**: exige uma biblioteca de criptografia no
  navegador — precisa de pesquisa técnica. Seria o recurso que justifica a pegada
  de "cofre".
- **Desbloquear**: remover a senha de um PDF que o usuário já conhece.
- **Redação (ocultar de verdade)**: apagar texto/imagem sensível rasterizando a
  área — remove o conteúdo, não só cobre. Muito alinhado ao público.
- **Assinar PDF**: assinatura visual (desenhar/carimbar) aplicada localmente.

### P3 — Conversões viáveis com limitações
- **PDF → Word (.docx básico)**: a partir do texto, sem layout complexo.
- **PDF → Markdown**: heurístico (títulos/listas/tabelas), sem IA.
- **Comparar PDF**: diferença de texto entre duas versões.
- **Reparar PDF**: tentar re-salvar via pdf-lib para corrigir arquivos problemáticos.

## Fora de escopo (quebrariam "tudo local" ou inviáveis bem no navegador)
- **Word/PowerPoint/Excel → PDF**: exigem motor de renderização de Office.
- **HTML → PDF por URL**: exigiria buscar a URL (rede) e renderizar.
- **PDF → PowerPoint/Excel**: extração estrutural instável.
- **PDF/A**: conformidade real difícil de garantir no cliente.
- **IA (Resumir, Traduzir)**: exigiriam enviar o conteúdo a um modelo/servidor,
  contrariando a promessa. Reavaliar só se houver modelo local (WASM) viável.

## Impact

- Capabilities futuras (ex.: `security`, `convert`, `edit`) ganham novos requisitos.
- Cada item aprovado vira sua própria change, com implementação e testes.
- "Proteger com senha" precisa de decisão sobre biblioteca de criptografia vendored.
