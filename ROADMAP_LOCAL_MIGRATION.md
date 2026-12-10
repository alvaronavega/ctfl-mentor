# Roadmap de Migração: Mentor CTFL Local & Multi-Provider (STATUS: CONCLUÍDO)

Este documento detalha os passos necessários para remover as dependências de serviços gerenciados do Google (Firebase/Gemini) e permitir que o Mentor CTFL rode localmente com qualquer provedor de IA.

## 1. Desacoplamento do Banco de Dados (Firebase -> Local)
O objetivo é permitir que os dados de progresso, lições geradas e flashcards sejam salvos no seu próprio computador.

*   [x] **Substituição do Firestore**:
    *   Implementada persistência via **SQLite** (`sqlite3` + `sqlite`) no backend.
    *   Criado `src/db/database.ts` para gestão do banco local `mentor_ctfl.db`.
    *   Adaptado o `src/services/storeService.ts` para realizar chamadas à API que interage com o SQLite.
*   [x] **Remoção do Firebase Auth**:
    *   Substituído o fluxo de login por um sistema de perfil local simples armazenado no navegador.
    *   Dependências de `firebase/auth` removidas.

## 2. Abstração de LLMs (Multi-Provider API)
O app agora é agnóstico a provedor, permitindo usar Ollama, OpenAI, OpenRouter, etc.

*   [x] **Criação do AI Client Universal**:
    *   `src/lib/geminiClient.ts` expandido para suportar múltiplos provedores via Proxy no servidor.
    *   Suporte a provedores OpenAI-Compatible (Ollama, LM Studio, etc).
*   [x] **Descoberta Automática de Modelos**:
    *   Implementado botão "Carregar Modelos Disponíveis" que consulta o endpoint `/v1/models` do provedor configurado.
*   [x] **Interface de Configuração de IA**:
    *   Nova UI em "Configurações" para gerenciar Provedor, Base URL, API Key e seleção de modelo.

## 3. Dinâmica do Curso e Syllabus
*   [x] **Syllabus Integrado**:
    *   O curso utiliza o syllabus oficial definido em `src/constants.ts` para manter a estrutura dinâmica.
*   [x] **Sistema RAG (Knowledge Base)**:
    *   Implementado `src/data/knowledgeBase.ts` com Syllabus oficial e Simulados.
    *   Servidor agora realiza injeção de contexto (Retrieval) automaticamente em todas as requisições de IA.
    *   Suporte garantido para funcionamento 100% offline quando usado com modelos locais (Ollama).

## 4. Mudanças no Servidor (`server.ts`)
*   [x] **Proxy Genérico**:
    *   Adicionado endpoint `/api/ai/proxy` para evitar erros de CORS ao conectar com Ollama local ou APIs externas.

## 5. Cleanup de Dependências (CONCLUÍDO)
*   [x] **package.json**: Removidas bibliotecas `firebase` e `@google/genai`.
*   [x] **Arquivos de Configuração**: Deletados `firebase-applet-config.json`, `firebase-blueprint.json`, `firestore.rules` e `src/lib/firebase.ts`.

