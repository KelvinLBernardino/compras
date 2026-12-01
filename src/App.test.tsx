// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import App from './App'
import { db } from './db/db'
import { addItem } from './db/items'

beforeAll(() => {
  // jsdom não implementa showModal/close do <dialog>
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.open = true
  }
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.open = false
    this.dispatchEvent(new Event('close'))
  }
})

beforeEach(async () => {
  await db.delete()
  await db.open()
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

function renderApp(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

describe('fluxo principal', () => {
  it('sem listas: abre em "Minhas listas" vazia', async () => {
    renderApp()
    expect(await screen.findByText('Nenhuma lista ainda.')).toBeTruthy()
  })

  it('cria lista, adiciona itens, evita duplicado e edita categoria', async () => {
    const user = userEvent.setup()
    renderApp()

    await user.click(await screen.findByText('+ Nova lista'))
    await user.click(screen.getByRole('button', { name: 'Criar' }))

    const input = await screen.findByLabelText('Nome do item')
    await user.type(input, 'Leite{Enter}')
    await screen.findByText('“Leite” adicionado')
    await user.type(input, 'Banana{Enter}')
    await user.type(input, 'leite{Enter}')
    await screen.findByText('“leite” já está na lista')
    expect(input).toHaveProperty('value', '')
    expect(await db.items.count()).toBe(2)

    // edita Banana → Hortifrúti, quantidade e observação
    await user.click(screen.getByRole('button', { name: /Banana/ }))
    await user.type(screen.getByLabelText('Quantidade'), '6')
    await user.selectOptions(screen.getByLabelText('Categoria'), 'Hortifrúti')
    await user.type(screen.getByLabelText('Observação'), 'madura')
    await user.click(screen.getByRole('button', { name: 'Salvar' }))

    const group = (await screen.findByRole('heading', { name: 'Hortifrúti' })).closest('section')!
    expect(within(group).getByText('Banana')).toBeTruthy()
    expect(within(group).getByText('madura')).toBeTruthy()
    expect(within(group).getByText('6')).toBeTruthy()
  })

  it('com lista ativa: abre direto nela', async () => {
    const id = await db.lists.add({ name: 'Mercado', status: 'active', createdAt: 1, updatedAt: 1 })
    renderApp()
    expect(await screen.findByRole('heading', { name: 'Mercado' })).toBeTruthy()
    expect(id).toBeGreaterThan(0)
  })

  it('modo compra: marca itens, mostra progresso e finaliza levando pendentes', async () => {
    const user = userEvent.setup()
    const id = await db.lists.add({ name: 'Mercado', status: 'active', createdAt: 1, updatedAt: 1 })
    await addItem(id, { name: 'Arroz' })
    await addItem(id, { name: 'Café' })
    renderApp(`/lista/${id}`)

    await user.click(await screen.findByRole('button', { name: 'Ir às compras' }))
    expect(await screen.findByText('0 de 2 no carrinho')).toBeTruthy()

    await user.click(screen.getByRole('checkbox', { name: /Arroz/ }))
    expect(await screen.findByText('1 de 2 no carrinho')).toBeTruthy()
    expect(screen.getByRole('checkbox', { name: /Arroz/ }).getAttribute('aria-checked')).toBe('true')

    await user.click(screen.getByRole('button', { name: 'Finalizar compra' }))
    expect(screen.getByText(/Não comprados: Café/)).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Finalizar' }))

    // vai para a lista nova, só com o Café
    const heading = await screen.findByRole('heading', { name: /^Compras \d{2}\/\d{2}$/ })
    expect(heading).toBeTruthy()
    expect(await screen.findByRole('button', { name: /Café/ })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Arroz/ })).toBeNull()
    expect((await db.lists.get(id))?.status).toBe('archived')
  })

  it('modo compra: finalizar tudo comprado volta para "Minhas listas"', async () => {
    const user = userEvent.setup()
    const id = await db.lists.add({ name: 'Mercado', status: 'active', createdAt: 1, updatedAt: 1 })
    await addItem(id, { name: 'Arroz' })
    renderApp(`/lista/${id}/compras`)

    await user.click(await screen.findByRole('checkbox', { name: /Arroz/ }))
    expect(await screen.findByText('Tudo no carrinho!')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Finalizar compra' }))
    await user.click(screen.getByRole('button', { name: 'Finalizar' }))
    expect(await screen.findByText('Nenhuma lista ainda.')).toBeTruthy()
  })

  it('arquivadas: abre somente leitura e reutiliza juntando na lista ativa', async () => {
    const user = userEvent.setup()
    const old = await db.lists.add({ name: 'Novembro', status: 'active', createdAt: 1, updatedAt: 1 })
    const arroz = await addItem(old, { name: 'Arroz' })
    await addItem(old, { name: 'Café' })
    await db.items.update(arroz.id, { checked: true })
    await db.lists.update(old, { status: 'archived', archivedAt: Date.now() })
    const current = await db.lists.add({ name: 'Dezembro', status: 'active', createdAt: 2, updatedAt: 2 })
    await addItem(current, { name: 'café' })

    renderApp('/listas')
    await user.click(await screen.findByText('Compras anteriores (1) →'))
    expect(await screen.findByText(/1 de 2 comprados/)).toBeTruthy()
    await user.click(screen.getByText('Novembro'))

    // somente leitura: sem campo de adicionar e sem "Ir às compras"
    expect(await screen.findByText(/Compra finalizada em/)).toBeTruthy()
    expect(screen.queryByLabelText('Nome do item')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Ir às compras' })).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Reutilizar lista' }))
    expect((screen.getByLabelText('Juntar em “Dezembro”') as HTMLInputElement).checked).toBe(true)
    await user.click(screen.getByRole('button', { name: 'Reutilizar' }))

    expect(await screen.findByRole('heading', { name: 'Dezembro' })).toBeTruthy()
    expect(await screen.findByRole('button', { name: /Arroz/ })).toBeTruthy()
    expect(await db.items.where('listId').equals(current).count()).toBe(2) // café não duplicou
  })

  it('autocomplete: sugere pelo histórico e um toque adiciona com a categoria aprendida', async () => {
    const user = userEvent.setup()
    const padaria = (await db.categories.filter((c) => c.name === 'Padaria').first())!.id
    const old = await db.lists.add({ name: 'Antiga', status: 'archived', createdAt: 1, updatedAt: 1 })
    await addItem(old, { name: 'Pão francês', categoryId: padaria })
    const id = await db.lists.add({ name: 'Atual', status: 'active', createdAt: 2, updatedAt: 2 })
    renderApp(`/lista/${id}`)

    await user.type(await screen.findByLabelText('Nome do item'), 'pa')
    const chips = await screen.findByRole('list', { name: 'Sugestões' })
    await user.click(within(chips).getByRole('button', { name: 'Pão francês' }))

    const group = (await screen.findByRole('heading', { name: 'Padaria' })).closest('section')!
    expect(within(group).getByText('Pão francês')).toBeTruthy()
    expect(screen.getByLabelText('Nome do item')).toHaveProperty('value', '')
  })

  it('configurações: cria categoria e ela fica disponível na edição do item', async () => {
    const user = userEvent.setup()
    renderApp('/listas')
    await user.click(await screen.findByLabelText('Configurações'))
    await user.click(await screen.findByRole('button', { name: '+ Nova categoria' }))
    await user.type(screen.getByLabelText('Nome'), 'Pet')
    await user.click(screen.getByRole('button', { name: 'Salvar' }))
    expect(await screen.findByRole('button', { name: 'Pet' })).toBeTruthy()

    // nome repetido mostra erro
    await user.click(screen.getByRole('button', { name: '+ Nova categoria' }))
    await user.type(screen.getByLabelText('Nome'), 'pet')
    await user.click(screen.getByRole('button', { name: 'Salvar' }))
    expect((await screen.findByRole('alert')).textContent).toMatch(/Já existe/)
    await user.click(screen.getByRole('button', { name: 'Cancelar' }))

    const id = await db.lists.add({ name: 'L', status: 'active', createdAt: 1, updatedAt: 1 })
    await addItem(id, { name: 'Ração' })
    cleanup()
    renderApp(`/lista/${id}`)
    await user.click(await screen.findByRole('button', { name: /Ração/ }))
    await user.selectOptions(screen.getByLabelText('Categoria'), 'Pet')
    await user.click(screen.getByRole('button', { name: 'Salvar' }))
    expect(await screen.findByRole('heading', { name: 'Pet' })).toBeTruthy()
  })

  it('backup: lembra na tela inicial e some depois de compartilhar', async () => {
    const user = userEvent.setup()
    const shared: File[] = []
    Object.assign(navigator, {
      canShare: () => true,
      share: async ({ files }: { files: File[] }) => void shared.push(...files),
    })
    const id = await db.lists.add({ name: 'L', status: 'active', createdAt: 1, updatedAt: 1 })
    await addItem(id, { name: 'Arroz' })
    renderApp('/listas')

    await user.click(await screen.findByText('Fazer backup →'))
    expect(await screen.findByText('Nenhum backup feito ainda.')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Compartilhar backup…' }))
    expect(await screen.findByText('Backup compartilhado.')).toBeTruthy()
    expect(await screen.findByText(/Último backup: .* \(hoje\)/)).toBeTruthy()

    expect(shared[0].name).toMatch(/^compras-backup-\d{4}-\d{2}-\d{2}\.json$/)
    expect(JSON.parse(await shared[0].text()).data.items[0].name).toBe('Arroz')

    await user.click(screen.getByLabelText('Voltar'))
    await screen.findByText('L')
    expect(screen.queryByText('Fazer backup →')).toBeNull()
    Reflect.deleteProperty(navigator, 'canShare')
    Reflect.deleteProperty(navigator, 'share')
  })

  it('backup: restaura arquivo após confirmação e rejeita arquivo inválido', async () => {
    const user = userEvent.setup({ applyAccept: false })
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true)
    const id = await db.lists.add({ name: 'Do backup', status: 'active', createdAt: 1, updatedAt: 1 })
    await addItem(id, { name: 'Feijão' })
    const { createBackup } = await import('./db/backup')
    const content = JSON.stringify(await createBackup())
    await db.lists.clear()
    await db.items.clear()

    renderApp('/config')
    const input = await screen.findByLabelText('Arquivo de backup')

    await user.upload(input, new File(['bobagem'], 'x.json', { type: 'application/json' }))
    expect((await screen.findByRole('alert')).textContent).toMatch(/JSON inválido/)
    expect(confirmSpy).not.toHaveBeenCalled()

    await user.upload(input, new File([content], 'b.json', { type: 'application/json' }))
    expect(await screen.findByText(/restaurado\./)).toBeTruthy()
    expect(confirmSpy.mock.calls[0][0]).toMatch(/1 lista ativa.*1 item/s)
    expect((await db.lists.toArray()).map((l) => l.name)).toEqual(['Do backup'])
  })

  it('atalho "Adicionar item" sem listas: cria uma e foca o campo', async () => {
    renderApp('/atalho/adicionar')
    const input = await screen.findByLabelText('Nome do item')
    await waitFor(() => expect(document.activeElement).toBe(input))
    expect(await db.lists.count()).toBe(1)
  })

  it('atalho "Adicionar item" usa a lista ativa mais recente', async () => {
    await db.lists.add({ name: 'Velha', status: 'active', createdAt: 1, updatedAt: 1 })
    await db.lists.add({ name: 'Recente', status: 'active', createdAt: 2, updatedAt: 2 })
    renderApp('/atalho/adicionar')
    expect(await screen.findByRole('heading', { name: 'Recente' })).toBeTruthy()
    expect(await db.lists.count()).toBe(2)
  })

  it('atalho "Ir às compras" abre o modo compra', async () => {
    const id = await db.lists.add({ name: 'Mercado', status: 'active', createdAt: 1, updatedAt: 1 })
    await addItem(id, { name: 'Arroz' })
    renderApp('/atalho/comprar')
    expect(await screen.findByText('0 de 1 no carrinho')).toBeTruthy()
  })

  it('id de lista inválido volta para "Minhas listas"', async () => {
    renderApp('/lista/abc')
    expect(await screen.findByText('Nenhuma lista ainda.')).toBeTruthy()
  })

  it('excluir lista volta para "Minhas listas"', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const user = userEvent.setup()
    const id = await db.lists.add({ name: 'Velha', status: 'active', createdAt: 1, updatedAt: 1 })
    renderApp(`/lista/${id}`)

    await user.click(await screen.findByLabelText('Opções da lista'))
    await user.click(screen.getByRole('button', { name: 'Excluir lista' }))
    expect(await screen.findByText('Nenhuma lista ainda.')).toBeTruthy()
    await waitFor(async () => expect(await db.lists.count()).toBe(0))
  })
})
