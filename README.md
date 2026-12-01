# Compras

Lista de compras pessoal, instalável no Android como app (PWA), funcionando offline,
com todos os dados salvos **apenas no aparelho**. Detalhes e decisões em [PLANO.md](PLANO.md).

## Instalar no celular (Android)

1. Abra **https://kelvinlbernardino.github.io/compras/** no **Chrome**.
2. Menu ⋮ → **Instalar app** (ou "Adicionar à tela inicial").
3. Pronto: o ícone fica na tela inicial e o app abre sem a barra do navegador, mesmo sem internet.

Segurando o dedo no ícone aparecem os atalhos **Adicionar item** e **Ir às compras**.

## Como usar

- **Ao longo dos dias:** abra o app (ele abre na sua lista atual) e adicione o que está acabando.
  As sugestões aparecem ao tocar no campo; um toque no chip adiciona.
- **No mercado:** *Ir às compras* → toque nos itens conforme coloca no carrinho (a tela fica ligada).
- **No fim:** *Finalizar compra* → a lista vai para *Compras anteriores*; o que faltou pode ir para uma lista nova.
- **Reutilizar:** abra uma compra anterior → *Reutilizar lista* (junta na lista atual sem duplicar).
- **Categorias:** ⚙ Configurações → crie as suas e ordene pelos corredores do seu mercado.
- **Backup:** ⚙ Configurações → *Compartilhar backup…* (Drive, WhatsApp, e-mail).
  O app lembra se você ficar 14 dias sem backup. **Sem backup, limpar os dados do Chrome apaga tudo.**

## Desenvolvimento

```bash
npm install
npm run dev            # servidor local
npm test               # testes (Vitest)
npm run lint           # oxlint
npm run build          # build de produção em dist/
npm run preview        # serve o build (testa PWA/offline)
npm run icons          # regenera os ícones a partir de public/icon.svg
```

Para ver no celular na mesma rede: `npm run dev -- --host` e acesse o IP do computador
(a instalação como app só funciona em HTTPS ou localhost — use o GitHub Pages para isso).

Estrutura: `src/db` (banco IndexedDB/Dexie e regras de negócio), `src/features` (telas),
`src/components` (UI reutilizável), `src/lib` (utilitários).

## Deploy

Cada push na `main` publica automaticamente no GitHub Pages via
[.github/workflows/deploy.yml](.github/workflows/deploy.yml).
No repositório: *Settings → Pages → Source: GitHub Actions*.
