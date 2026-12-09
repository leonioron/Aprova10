# Aprova10 (v1.0.0)

Aplicativo mobile-first (Web + APK Android via Capacitor) para preparação diária em concursos públicos.

## Recursos principais

- **Meta Diária de 10 Questões**: seleção de temas prioritários, geração de 10 questões inéditas via IA (Gemini) ou montagem instantânea com o banco local offline, em formato Múltipla Escolha (A–E), Certo/Errado ou Misto.
- **Simulado Fiel ao Edital**: cole o texto integral do edital ou anexe um arquivo `.pdf` / `.txt` para que a IA identifique banca, cargo, pesos e conteúdo programático, gerando uma prova completa com cronômetro, cartão-resposta e desempenho por disciplina.
- **Banco de Questões Híbrido**: filtre, busque, resolva, edite ou exclua questões geradas por IA, criadas manualmente ou do catálogo base local, sempre com paginação de 5 itens por página e retorno automático ao topo da lista.
- **Painel e Gráfico de Desempenho**: gráfico interativo destacando **Total de Questões vs. Acertos** (7 dias, 14 dias ou por disciplina), além de 3 temas visuais (**Escuro Alto Contraste**, **Claro Editorial** e **Colorido Vibrante**).
- **Persistência 100% Offline & Portabilidade**: armazenamento local-first em `IndexedDB` com fallback e sincronização automática em `localStorage`, exportação/importação em `.json` (mesclar ou substituir tudo), relatório `.csv`, compartilhamento nativo Android (`@capacitor/filesystem` + `@capacitor/share`) e fallback copiar/colar texto JSON.

## Como rodar localmente

### Pré-requisitos
- Node.js 22+
- Chave da API Gemini configurada em `.env` (`GEMINI_API_KEY`) para os recursos de geração por IA.

### Instalação e execução

```bash
npm install --legacy-peer-deps
cp .env.example .env
# Edite o arquivo .env inserindo sua GEMINI_API_KEY
npm run dev
```

O aplicativo ficará acessível em `http://localhost:3000`.

### Scripts úteis

- `npm run dev`: inicia o servidor Express + Vite (porta 3000) com rotas de IA ativas.
- `npm run build`: gera o bundle estático de produção em `dist/`.
- `npm run lint`: executa verificação de tipos TypeScript (`tsc --noEmit`).
- `npm run android:sync`: compila a web (`vite build`) e sincroniza os assets com `android/`.
- `npm run android:open`: abre o projeto nativo no Android Studio.

## Gerando o APK Android

Consulte o guia passo a passo completo em [`BUILD_APK.md`](./BUILD_APK.md) para compilar e baixar o APK pelo GitHub Actions ou localmente.
