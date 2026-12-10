<div align="center">

# 🧠 CTFL Study Mentor (ISTQB v4.0.1)

[![ISTQB CTFL v4.0.1](https://img.shields.io/badge/ISTQB-CTFL_v4.0.1-blue?style=for-the-badge&logo=bookstack)](https://www.istqb.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-cyan?style=for-the-badge&logo=react)](https://react.dev/)
[![SQLite](https://img.shields.io/badge/SQLite-Local-emerald?style=for-the-badge&logo=sqlite)](https://www.sqlite.org/)
[![License: Apache 2.0](https://img.shields.io/badge/License-Apache_2.0-yellow.svg?style=for-the-badge)](https://opensource.org/licenses/Apache-2.0)

> **O assistente definitivo, offline-first e inteligente para a sua aprovação na certificação ISTQB Certified Tester Foundation Level (CTFL) v4.0.1.**

*Desenvolvido por **Alvaro Navega***

[![LinkedIn](https://img.shields.io/badge/LinkedIn-Alvaro_Navega-blue?style=flat&logo=linkedin)](https://www.linkedin.com/in/alvaronavega/)

---

</div>

## 🌟 Sobre o Projeto

O **CTFL Study Mentor** é uma plataforma de estudos de nível profissional projetada especificamente para candidatos à certificação **ISTQB CTFL v4.0.1**. 

Com uma arquitetura **100% offline-first**, todas as 22 lições oficiais, simulados adaptativos (níveis K1 a K3), banco de flashcards com repetição espaçada SM-2, caderno de anotações e IA local funcionam sem dependência de internet. Caso deseje expandir com aulas e chats sob medida, o sistema conecta-se de forma segura a provedores de IA (Google Gemini, OpenAI, OpenRouter ou Ollama/GGUF local), mantendo chaves restritas estritamente ao cofre `.env` do servidor.

---

## ✨ Principais Funcionalidades

- **📚 Syllabus Oficial v4.0.1 Completo:** 6 capítulos e 22 lições estruturadas com seções detalhadas, conceitos-chave interativos (com glossário e áudio), exemplos práticos do mercado e quiz de fixação.
- **📖 Texto na Íntegra (Syllabus Oficial):** Visualize a referência completa e aprofundada de cada tópico a qualquer momento.
- **🔊 Síntese de Voz Inteligente em pt-BR (TTS):** Narração neural de alta qualidade com vozes online do navegador e suporte a modelos neurais locais offline (**Kokoro 82M** e **Piper TTS**).
- **🧠 Repetição Espaçada (Algoritmo SuperMemo SM-2):** Flashcards criados automaticamente ou gerados a partir do chat do Tutor e notas pessoais para fixação na memória de longo prazo.
- **📝 Simulados Adaptativos K1–K3:** Testes cronometrados com questões inéditas e relatórios detalhados de desempenho.
- **📂 Caderno, Rascunho Livre & Lembretes:** Salve macetes, fórmulas (ex.: PERT, BVA, Particionamento) e organize sua rotina no cronograma.
- **🔒 Privacidade Absoluta & Zero Chaves no Browser:** Todo o progresso, anotações e preferências residem em um banco **SQLite** local. As chaves de API nunca ficam expostas no navegador.

---

## 🚀 Guia de Instalação e Execução Local

Siga o passo a passo abaixo para rodar o projeto em sua máquina em poucos minutos:

### 1. Pré-requisitos
Certifique-se de ter instalado em seu ambiente:
- **Node.js** (versão 18.x ou superior recomendada)
- **npm** ou **yarn**

### 2. Clonar o Repositório e Instalar Dependências
```bash
# Clone o repositório
git clone https://github.com/alvaronavega/ctfl-mentor.git

# Entre na pasta do projeto
cd ctfl-mentor

# Instale todas as dependências
npm install
```
*(Nota para usuários **Windows**: O pacote `sqlite3` utiliza nativamente arquivos compilados em C++. Caso ocorra erro de "bindings", certifique-se de ter as ferramentas de compilação do Windows instaladas rodando no PowerShell como Administrador: `npm install --global windows-build-tools` ou `npm install sqlite3 --build-from-source`)*

### 3. Configurar Variáveis de Ambiente (Opcional)
Se desejar utilizar IA online (Google Gemini, OpenAI, etc.), crie um arquivo `.env` na raiz do projeto com base no arquivo `.env.example`:

**No Linux / macOS:**
```bash
cp .env.example .env
```

**No Windows (PowerShell / Prompt de Comando):**
```cmd
copy .env.example .env
```

Abra o arquivo `.env` gerado e insira sua chave de API (ex.: `GEMINI_API_KEY="AIza..."`). 
*Nota: Se nenhuma chave for informada, o aplicativo rodará perfeitamente em **Modo 100% Offline** utilizando a base oficial pré-seemeada.*

### 4. Iniciar em Modo de Desenvolvimento
```bash
npm run dev
```
O servidor iniciará automaticamente na porta **3000**. Abra no seu navegador:
```text
http://localhost:3000
```

### Ambiente de testes (planejado)

**Ainda não implementado:** o projeto não possui script `npm test`, reconhecimento de `APP_ENV=test` nem proteção automática para isolar bancos de teste. Não use essa variável como garantia de segurança no estado atual.

O plano é que o futuro comando de testes defina `APP_ENV=test` apenas para sua execução, sem precisar de arquivo `.env` e de forma compatível com Windows e Linux. A variável não é uma credencial. A configuração de IA descrita acima continua usando `.env` na versão atual.

Para proteger os dados, os testes deverão usar um arquivo SQLite temporário no modo pessoal ou bancos MySQL/PostgreSQL descartáveis e credenciais isoladas no modo servidor. O sistema deverá recusar a execução quando não conseguir confirmar o isolamento; `APP_ENV=test`, sozinho, não será suficiente. Veja o [roadmap](ROADMAP_REFINAMENTO.md).

---

## 🛠️ Tecnologias Utilizadas

- **Frontend:** React 19, TypeScript, Tailwind CSS, Motion (Framer Motion), Lucide Icons, React Markdown.
- **Backend & Banco de Dados:** Node.js, Express, SQLite (`sqlite3`/`sqlite`), `pdf-parse` para upload e indexação RAG de PDFs próprios.
- **IA & TTS:** `@google/genai` (SDK Oficial Gemini), `node-llama-cpp` (GGUF local), WebAssembly (Piper TTS & Kokoro 82M).

---

## 📄 Licença

Distribuído sob a licença **Apache 2.0**. Veja o arquivo `LICENSE` para mais detalhes.

---
<div align="center">
  <sub>Feito com dedicação para a comunidade de Qualidade de Software e QA.</sub>
</div>
