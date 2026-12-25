# Estante Aberta — Catálogo de Livros e Lista de Leitura

Aplicação web em **React 19 + TypeScript** para pesquisar livros, consultar sinopses e organizar uma estante pessoal de leitura consumindo a [**Open Library API**](https://openlibrary.org/developers/api) (API pública, gratuita e sem chave).

![Preview da Estante Aberta](docs/screenshot.png)

## Funcionalidades

- **Busca com Debounce e Sugestões**: consulta títulos, autores e assuntos na Open Library com carregamento inicial em destaque (`Machado de Assis`) e atalhos rápidos.
- **Filtros e Ordenação**: filtre os resultados por período de publicação (Clássicos, 1981–2010, Recentes) e idioma (Português, Inglês, Espanhol, Francês) e ordene por relevância, mais recentes, mais antigos ou número de edições.
- **Modal de Detalhes da Obra**: carrega `/works/{id}.json` sob demanda para exibir sinopse completa, assuntos, primeira publicação, contagem de edições e idiomas, com suporte a tecla `Esc`.
- **Minha Estante (`localStorage`)**: salve livros como **Quero ler**, **Lendo** ou **Lido**, filtre por status com contadores em tempo real e remova itens quando desejar.
- **Capas com Fallback**: carrega capas reais via `covers.openlibrary.org` com placeholder estilizado caso a obra não possua capa cadastrada.
- **Experiência Completa**: estados de carregamento, erro com botão de nova tentativa, estado vazio e tema claro/escuro persistido.

## API Pública Consumida

- **Open Library API** — `https://openlibrary.org` (sem autenticação / sem chaves de API):
  - `GET https://openlibrary.org/search.json?q={termo}&limit=20`
  - `GET https://openlibrary.org/works/{id}.json`
  - Capas: `https://covers.openlibrary.org/b/id/{cover_i}-M.jpg`

## Stack

- **React 19.3.1** + **TypeScript 7** (strict)
- **Vite 8** + **@vitejs/plugin-react**
- **Vitest 5** + **Testing Library** + **jsdom**
- **Oxlint** para análise estática
- **Lucide React** para ícones
- **GitHub Actions** (CI em Node 22)

## Estrutura do Projeto

```text
src/
├── components/
│   ├── BookCard.tsx
│   ├── BookCover.tsx
│   └── BookDetailModal.tsx
├── hooks/
│   ├── useDebounce.ts
│   └── useLocalStorage.ts
├── services/
│   ├── openLibraryApi.ts
│   └── openLibraryApi.test.ts
├── types/
│   └── book.ts
├── utils/
│   ├── bookHelpers.ts
│   └── bookHelpers.test.ts
├── App.tsx
├── App.test.tsx
├── App.css
├── index.css
└── main.tsx
```

## Como Executar Localmente

```bash
# Instalar dependências
npm install

# Iniciar servidor de desenvolvimento
npm run dev

# Executar lint
npm run lint

# Executar testes unitários e de componentes
npm test

# Gerar build de produção
npm run build
```
