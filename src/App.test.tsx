// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import App from './App'
import { db } from './db/db'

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
