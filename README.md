# Compras

Lista de compras pessoal, instalável no Android como PWA, com dados salvos apenas no aparelho.
Detalhes do projeto em [PLANO.md](PLANO.md).

## Desenvolvimento

```bash
npm install
npm run dev            # servidor local
npm run build          # build de produção em dist/
npm run preview        # serve o build (testa PWA/offline)
npm test               # testes (Vitest)
npm run icons          # regenera os ícones a partir de public/icon.svg
```

Para testar no celular na mesma rede: `npm run dev -- --host` e acesse o IP do computador.
(A instalação como app só funciona em HTTPS ou localhost — use o GitHub Pages para isso.)

## Deploy

Cada push na `main` publica automaticamente no GitHub Pages via
[.github/workflows/deploy.yml](.github/workflows/deploy.yml).
No repositório: *Settings → Pages → Source: GitHub Actions*.
