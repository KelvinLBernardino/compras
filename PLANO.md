# Compras — Plano do projeto

App pessoal de lista de compras para Android, instalado como PWA (ícone na tela inicial),
funcionando offline e com todos os dados salvos **somente no celular**.

## Decisões

| Tema | Decisão |
|---|---|
| Distribuição | PWA no GitHub Pages (https://kelvinlbernardino.github.io/compras/). Só o código é hospedado; os dados ficam no aparelho. |
| Stack | React + TypeScript + Vite |
| Dados | IndexedDB via Dexie.js (`useLiveQuery` para reatividade) |
| PWA | `vite-plugin-pwa` (manifest + Service Worker, offline) |
| Rotas | React Router com `HashRouter` (evita 404 no Pages) |
| Estilo | CSS puro global (`src/index.css`), mobile-first, tema claro/escuro automático |
| Testes | Vitest + fake-indexeddb (banco) + Testing Library/jsdom (telas) |
| Deploy | GitHub Actions → GitHub Pages a cada push na `main` |
| Versionamento | GitHub: KelvinLBernardino/compras (público) |

## Fluxo de uso

1. **Ao longo dos dias:** percebeu que algo está acabando → abre o app → adiciona o item na lista ativa.
   - O app abre direto na lista ativa mais recente, com o campo de adicionar sempre visível.
   - Atalhos no ícone (pressionar e segurar): **"Adicionar item"** (abre a lista atual com o campo
     em foco; cria uma lista se não houver) e **"Ir às compras"**.
   - Autocomplete com itens já usados, preenchendo a categoria automaticamente.
2. **No mercado:** "Ir às compras" → modo compra → marca item a item.
   - Ainda é possível adicionar itens durante a compra.
3. **Ao terminar:** "Finalizar compra" → lista arquivada (somente leitura).
4. **Próxima vez:** criar uma lista nova, ou **reutilizar** uma arquivada (cria cópia com tudo desmarcado).

## Telas

1. **Início** — lista ativa em destaque, outras listas ativas, "+ Nova lista", acesso às arquivadas.
2. **Lista (planejamento)** — campo de adição com autocomplete; itens agrupados por categoria;
   editar/remover item (nome, quantidade, observação, categoria); botão "Ir às compras".
3. **Modo compra** — itens por categoria (ordem do mercado), toque marca/desmarca, marcados vão ao fim
   do grupo riscados, progresso "12/20", tela sempre ligada (Wake Lock), "Finalizar compra".
4. **Arquivadas** — histórico com data da compra, "Reutilizar", excluir.
5. **Configurações** — categorias (criar, renomear, reordenar, cor, excluir), sugestões, backup.

## Regras de negócio

- **Finalizar compra:** arquiva a lista (`status = archived`, `archivedAt = agora`; não editável).
  Se houver itens não marcados, oferece (marcado por padrão) copiá-los para uma nova lista ativa.
- **Reutilizar:** copia os itens (desmarcados, com quantidade/observação/categoria) para uma lista ativa
  existente — sem duplicar nomes — ou para uma nova lista. Padrão: a lista ativa mais recente.
  A arquivada permanece intacta.
- **Arquivada:** somente leitura (mostra o que foi e o que não foi comprado); pode ser renomeada ou excluída.
- **Categorias:** padrão — Hortifrúti, Açougue, Padaria, Laticínios, Mercearia, Bebidas, Limpeza,
  Higiene, Outros. O usuário pode **criar novas**, renomear, reordenar e excluir.
  Ao excluir uma categoria em uso, os itens vão para "Outros" (que não pode ser excluída).
- **Itens duplicados:** adicionar um nome que já está na lista (ignorando acento/caixa) não duplica;
  avisa "já está na lista" e, se estava marcado, desmarca.
- **Categorias (gestão):** nome único (ignorando acento/caixa); nova entra antes de "Outros";
  reordenação por setas ↑↓ (ordem dos corredores).
- **Sugestões:** cada item adicionado atualiza o histórico (nome normalizado, última categoria,
  contagem, último uso). Com o campo de adicionar em foco aparecem chips: vazio = mais usados;
  digitando = começa com > início de palavra > contém, depois frequência. Não sugere o que já
  está na lista. Um toque no chip adiciona com a categoria aprendida. Removíveis em Configurações.
- **Backup:** `.json` versionado (`app`, `version`, `exportedAt`, `data` com listas, itens, categorias,
  sugestões). Exporta pelo menu de compartilhamento do Android ou salva em Downloads.
  Restaurar valida o arquivo inteiro antes (arquivo inválido não altera nada), mostra um resumo e
  pede confirmação; substitui todos os dados. Lembrete na tela inicial se nunca houve backup ou se
  o último tem 14 dias ou mais.
- **Persistência:** chamar `navigator.storage.persist()` para o Chrome não apagar os dados.

## Modelo de dados (IndexedDB)

```
lists       id, name, status('active'|'archived'), createdAt, updatedAt, archivedAt?
items       id, listId, name, quantity?, note?, categoryId, checked, order, createdAt
categories  id, name, color, order, locked (true só para "Outros")
suggestions id, key (nome normalizado, único), name, categoryId, count, lastUsedAt
meta        key, value   (lastBackupAt, schemaVersion)
```

## Estrutura

```
src/
  db/          schema Dexie, seeds, migrations
  features/
    lists/     início, arquivadas
    items/     planejamento, autocomplete
    shopping/  modo compra
    settings/  categorias, backup
  components/  UI reutilizável
  lib/         backup, wakeLock, helpers
.github/workflows/deploy.yml
```

## Roadmap

- [x] **1. Fundação** — Vite + TS, PWA, ícones, workflow de deploy
- [x] **2. Banco** — schema Dexie, seeds de categorias, persistência
- [x] **3. Listas e itens** — CRUD, adição rápida, app abre na lista ativa
- [x] **4. Modo compra** — marcar, progresso, Wake Lock, finalizar/arquivar
- [x] **5. Arquivadas** — histórico e reutilizar
- [x] **6. Categorias e sugestões** — CRUD de categorias (incl. novas), autocomplete
- [x] **7. Backup** — exportar/importar, aviso de último backup
- [x] **8. Polimento** — atalho "Adicionar item", tema escuro, testes no celular
- [x] **9. Publicação** — criar repositório no GitHub, ativar Pages, instalar no celular
