export function buildSyllabusExtractPrompt(text: string): string {
  return `
Você vai receber o texto extraído de um PDF de syllabus.

Tarefa: extrair uma estrutura de curso e retornar SOMENTE JSON válido, sem markdown.

Regras:
- Sempre inclua "version" (string).
- Sempre inclua "items" (array).
- IDs devem ser estáveis e determinísticos, preferencialmente baseados em códigos do syllabus quando existirem.
- Use tipos: module, lesson, objective, question.
- Cada item deve conter: id, type, title (quando aplicável), parentId (quando aplicável), sortOrder (número quando aplicável), payload (objeto).
- Não invente conteúdo ausente. Se não conseguir extrair com confiança, deixe payload mínimo e sinalize no payload com {"confidence":0..1}.

Esquema:
{
  "version": "4.0.1",
  "items": [
    { "id": "ctfl-4.0.1:m1", "type": "module", "title": "Fundamentos", "sortOrder": 1, "payload": { "confidence": 1 } },
    { "id": "ctfl-4.0.1:m1:l1", "type": "lesson", "title": "1.1 O que é Teste?", "parentId": "ctfl-4.0.1:m1", "sortOrder": 1, "payload": { "confidence": 0.9 } }
  ]
}

Texto:
${text}
`;
}
