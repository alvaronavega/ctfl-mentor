# ISSUE: Falha na Síntese de Voz (Lição) — "Unexpected token '<', "<!--# WJ5Z"... is not valid JSON"

## Sintoma

Ao ouvir uma lição (ex.: "1.1 O que é Teste?"), o app registra:

```
Erro em: Síntese de Voz (Lição)
Mensagem: Unexpected token '<', "<!--# WJ5Z"... is not valid JSON
```

## Causa raiz

As vozes offline (Kokoro e Piper) baixam os modelos do **huggingface.co** na primeira utilização.
Na rede corporativa o proxy bloqueia o domínio e devolve uma **página HTML de bloqueio (HTTP 403)**.
O marcador `<!--# WJ5Z...` é o início dessa página. O código tenta ler a resposta como JSON/modelo e quebra.

Confirmado a partir da máquina bloqueada:

| Destino | Resultado |
|---|---|
| `https://huggingface.co/...` | 403 `text/html` (página de bloqueio) e `UNABLE_TO_GET_ISSUER_CERT_LOCALLY` sem `--use-system-ca` |
| `hf-mirror.com` | 403 |
| `cdn.jsdelivr.net` | 200 (liberado) |
| `github.com` | 200 (liberado) |

Arquivos baixados em tempo de uso, todos de origem externa:

- Piper: `https://huggingface.co/diffusionstudio/piper-voices/resolve/main/pt/pt_BR/{faber/medium,edresson/low}/*.onnx(.json)`
- Kokoro: `https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/{config.json,tokenizer*.json,onnx/model_quantized.onnx,voices/*.bin}`
- Mapa de fonemas pt-BR (`ptBrPhonemizer.ts`): `pt_BR-faber-medium.onnx.json` do Hugging Face
- Phonemizer WASM do Piper: jsdelivr (liberado, mas agora também local)

## O que já foi feito neste repositório

- `/ort-wasm` serve o `onnxruntime-web` do `node_modules` com os content-types corretos (`server.ts`).
- `public/piper-wasm/piper_phonemize.{wasm,data}` versionados; `src/lib/tts.ts` usa `/piper-wasm/...` (sem CDN).
- `src/lib/localModels.ts` (novo): redireciona qualquer `fetch` para `https://huggingface.co/...` para `/models/hf/...` (servido localmente) e lança erro claro se o modelo local não existir, em vez do erro de JSON.
- `server.ts`: rota `/models/hf` serve `local-models/hf/` e responde **404 em JSON** (sem cair no HTML do SPA) quando falta arquivo.
- `scripts/download-tts-models.mjs` + `npm run setup:tts`: tenta baixar 11 arquivos listados no script para `local-models/hf/`. A lista ainda precisa ser validada com síntese real em um navegador.
- `.gitignore`: libera `local-models/**/*.onnx` e `*.bin` para poderem ser commitados.
- `eslint.config.js`: ignora o binário JS de `public/piper-wasm`.

`npm run lint` e `npm run build` passam. A rota `/models/hf` **não foi testada com um servidor reiniciado** (havia um `npm run dev` antigo ocupando a porta 3000): reinicie o servidor antes de testar.

## O que falta (precisa de uma máquina SEM bloqueio ao huggingface.co)

Os modelos **não puderam ser baixados** na máquina bloqueada e a solução completa ainda não foi validada. O objetivo é preparar as vozes Kokoro e Piper para funcionar sem acesso ao Hugging Face durante a narração.

### Na máquina liberada

1. Faça `git pull` e instale as dependências com `npm install`. Use uma versão recente compatível do Node.js, preferencialmente 22 ou superior. O `package-lock.json` rastreado está desatualizado; não dependa de `npm ci` sem corrigi-lo e revisá-lo primeiro.
2. Execute `npm run setup:tts`. O script faz download dos arquivos listados abaixo em `local-models/hf/`. Ele reutiliza qualquer arquivo existente não vazio sem verificar sua integridade: confira arquivos anteriores e remova apenas downloads parciais ou inválidos antes de tentar novamente.
3. Confira se todos os 11 arquivos existem, se os JSONs são válidos e se os modelos são binários reais, não respostas HTML ou ponteiros Git LFS. Verifique nomes, tamanhos, origem e licença de distribuição dos modelos.
4. Reinicie o servidor e teste cada voz Piper e Kokoro no navegador, inclusive a narração da lição. Use um navegador/perfil limpo e bloqueie acesso externo ao Hugging Face e CDNs na ferramenta de rede do navegador, mantendo `localhost` acessível. Confirme que não houve downloads externos nem uso de cache antigo. Teste também erro de modelo ausente; não considere a tarefa resolvida apenas porque o build ou o download passaram.
5. Se algo falhar, identifique e corrija a causa: rotas locais, URLs efetivamente solicitadas, arquivos necessários pelo `kokoro-js`/Transformers e Piper, versões de ONNX WASM, comportamento de cache e chamadas que não passam pelo redirecionamento de `fetch`. Documente resultados e limites reais; não afirme que tudo funciona offline sem testar.
6. Após validação e revisão dos tamanhos e licenças, combine com o usuário a forma de transportar os modelos: Git LFS, se o repositório e sua cota permitirem, ou cópia segura da pasta `local-models/`. Não envie `.env`, bancos pessoais ou outros arquivos privados. Faça commit/push somente quando solicitado.

Arquivos esperados em `local-models/hf/`:

```
diffusionstudio/piper-voices/resolve/main/pt/pt_BR/faber/medium/pt_BR-faber-medium.onnx
diffusionstudio/piper-voices/resolve/main/pt/pt_BR/faber/medium/pt_BR-faber-medium.onnx.json
diffusionstudio/piper-voices/resolve/main/pt/pt_BR/edresson/low/pt_BR-edresson-low.onnx
diffusionstudio/piper-voices/resolve/main/pt/pt_BR/edresson/low/pt_BR-edresson-low.onnx.json
onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/config.json
onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/tokenizer.json
onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/tokenizer_config.json
onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/onnx/model_quantized.onnx
onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/voices/{pf_dora,pm_alex,pm_santa}.bin
```

Arquivos de modelos podem ser grandes; confira o tamanho real e os limites/cotas do repositório antes de enviá-los. Se usar Git LFS, configure-o **antes de adicionar e commitar os modelos**, confira os padrões em `.gitattributes`, garanta que o remoto aceite LFS e valide o download em um clone novo. Se os binários já foram commitados como arquivos normais, simplesmente ativar LFS depois não corrige o histórico já criado. Como alternativa, copie a pasta fora do Git.

### Nesta máquina (bloqueada)

```bash
git pull
npm install
# reiniciar o servidor (a porta 3000 não pode estar com o processo antigo)
npm run dev
```

Depois de obter os modelos pelo método escolhido e reiniciar o servidor, teste todas as vozes em **Configurações > Voz** e em uma lição. Verifique a rede do navegador: espera-se não depender do Hugging Face ou de CDN durante a síntese, mas isso precisa ser comprovado após os ajustes.

## Observações

- A tela de erro agora deve mostrar `Modelo offline do Kokoro/Piper não encontrado ... Rode "npm run setup:tts"` se faltar algum arquivo.
- `package-lock.json` já estava modificado antes desta análise e foi mantido como estava; revisar antes de commitar.
- Os pesos `.onnx` e `.bin` em `local-models/` são explicitamente permitidos pelo `.gitignore`; verifique `git status` antes de adicionar arquivos.
- A funcionalidade de teste e `APP_ENV=test` mencionada no README ainda é apenas planejada; testes de TTS devem preservar o banco local do usuário.
