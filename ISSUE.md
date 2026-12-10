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
- `scripts/download-tts-models.mjs` + `npm run setup:tts`: baixa todos os arquivos necessários para `local-models/hf/`.
- `.gitignore`: libera `local-models/**/*.onnx` e `*.bin` para poderem ser commitados.
- `eslint.config.js`: ignora o binário JS de `public/piper-wasm`.

`npm run lint` e `npm run build` passam. A rota `/models/hf` **não foi testada com um servidor reiniciado** (havia um `npm run dev` antigo ocupando a porta 3000): reinicie o servidor antes de testar.

## O que falta (precisa de uma máquina SEM bloqueio ao huggingface.co)

Os modelos **não puderam ser baixados** na máquina bloqueada. Passo a passo:

### Na máquina liberada

```bash
git pull
npm install
npm run setup:tts          # baixa para local-models/hf/ (~250 MB)
git add local-models
git commit -m "chore(tts): add offline Kokoro and Piper models"
git push
```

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

Atenção ao tamanho: o `model_quantized.onnx` do Kokoro tem ~92 MB e fica perto do limite de 100 MB por arquivo do GitHub
(aviso a partir de 50 MB). Se o push for recusado, usar Git LFS: `git lfs track "local-models/**/*.onnx" "local-models/**/*.bin"`.

### Nesta máquina (bloqueada)

```bash
git pull
npm install
# reiniciar o servidor (a porta 3000 não pode estar com o processo antigo)
npm run dev
```

Depois, em **Configurações > Voz**, escolha Kokoro ou Piper e teste uma lição. Não deve haver mais acesso a huggingface.co.

## Observações

- A tela de erro agora deve mostrar `Modelo offline do Kokoro/Piper não encontrado ... Rode "npm run setup:tts"` se faltar algum arquivo.
- `package-lock.json` já estava modificado antes desta análise e foi mantido como estava; revisar antes de commitar.
- Alternativa se não quiser versionar ~250 MB: manter `local-models/` fora do git e copiar a pasta por pasta de rede/zip.
