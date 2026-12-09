import { describe, expect, it } from 'vitest'
import { buildTransactionsCsv, buildTransactionsCsvFileName } from './csv.js'

// Os testes rodam em America/Sao_Paulo (UTC−3), definido no vite.config.js.

const tx = (id, type, amountCents, extra = {}) => ({
  id,
  type,
  amountCents,
  description: 'Pix',
  occurredAt: '2026-12-10T15:00:00.000Z',
  deductFromSalary: false,
  ...extra,
})

const HEADER = 'Data;Tipo;Descrição;Valor;Descontado do salário'

const linesOf = (csv) => csv.slice(1).split('\r\n')

describe('buildTransactionsCsv', () => {
  it('começa com BOM UTF-8, usa \\r\\n e termina com quebra de linha', () => {
    const csv = buildTransactionsCsv([tx('a', 'salary_in', 100)])

    expect(csv).toBe(`\uFEFF${HEADER}\r\n10/12/2026 12:00;Meu Salário;Pix;1,00;\r\n`)
  })

  it('sem lançamentos, só o cabeçalho', () => {
    expect(buildTransactionsCsv([])).toBe(`\uFEFF${HEADER}\r\n`)
  })

  it('valor com sinal por tipo, vírgula decimal e sem separador de milhar', () => {
    const csv = buildTransactionsCsv([
      tx('in', 'salary_in', 500000, { occurredAt: '2026-12-10T15:03:00.000Z' }),
      tx('out', 'salary_out', 123456, { occurredAt: '2026-12-10T15:02:00.000Z' }),
      tx('biz', 'business_expense', 5, { occurredAt: '2026-12-10T15:01:00.000Z' }),
    ])

    expect(linesOf(csv).map((line) => line.split(';')[3])).toEqual(['Valor', '5000,00', '-1234,56', '-0,05', undefined])
  })

  it('coluna de desconto: Sim/Não só em marcenaria, vazia nos outros tipos', () => {
    const csv = buildTransactionsCsv([
      tx('biz-yes', 'business_expense', 100, { deductFromSalary: true, occurredAt: '2026-12-10T15:04:00.000Z' }),
      tx('biz-no', 'business_expense', 100, { deductFromSalary: false, occurredAt: '2026-12-10T15:03:00.000Z' }),
      tx('in', 'salary_in', 100, { deductFromSalary: true, occurredAt: '2026-12-10T15:02:00.000Z' }),
      tx('out', 'salary_out', 100, { deductFromSalary: true, occurredAt: '2026-12-10T15:01:00.000Z' }),
    ])

    expect(linesOf(csv)).toEqual([
      HEADER,
      '10/12/2026 12:04;Gasto da Marcenaria;Pix;-1,00;Sim',
      '10/12/2026 12:03;Gasto da Marcenaria;Pix;-1,00;Não',
      '10/12/2026 12:02;Meu Salário;Pix;1,00;',
      '10/12/2026 12:01;Saída do Meu Salário;Pix;-1,00;',
      '',
    ])
  })

  it('põe entre aspas e duplica as aspas de campos com ; " ou quebra de linha', () => {
    const csv = buildTransactionsCsv([
      tx('a', 'salary_out', 100, { description: 'MDF; cola', occurredAt: '2026-12-10T15:04:00.000Z' }),
      tx('b', 'salary_out', 100, { description: 'Tábua "pinus"', occurredAt: '2026-12-10T15:03:00.000Z' }),
      tx('c', 'salary_out', 100, { description: 'linha 1\nlinha 2', occurredAt: '2026-12-10T15:02:00.000Z' }),
      tx('d', 'salary_out', 100, { description: 'sem nada especial', occurredAt: '2026-12-10T15:01:00.000Z' }),
    ])

    expect(csv.slice(1)).toBe(
      [
        HEADER,
        '10/12/2026 12:04;Saída do Meu Salário;"MDF; cola";-1,00;',
        '10/12/2026 12:03;Saída do Meu Salário;"Tábua ""pinus""";-1,00;',
        '10/12/2026 12:02;Saída do Meu Salário;"linha 1\nlinha 2";-1,00;',
        '10/12/2026 12:01;Saída do Meu Salário;sem nada especial;-1,00;',
        '',
      ].join('\r\n'),
    )
  })

  it('ordena do mais recente para o mais antigo, com data e hora locais', () => {
    const csv = buildTransactionsCsv([
      tx('old', 'salary_out', 100, { description: 'antigo', occurredAt: '2026-12-01T02:30:00.000Z' }),
      tx('new', 'salary_out', 100, { description: 'novo', occurredAt: '2026-12-31T23:59:00.000Z' }),
    ])

    expect(linesOf(csv).slice(1, 3).map((line) => line.split(';').slice(0, 3).join(';'))).toEqual([
      '31/12/2026 20:59;Saída do Meu Salário;novo',
      '30/11/2026 23:30;Saída do Meu Salário;antigo',
    ])
  })
})

describe('buildTransactionsCsvFileName', () => {
  it('sem filtro: extrato-AAAA-MM.csv', () => {
    expect(buildTransactionsCsvFileName('2026-12')).toBe('extrato-2026-12.csv')
    expect(buildTransactionsCsvFileName('2026-12', null)).toBe('extrato-2026-12.csv')
  })

  it('com filtro: sufixo com o nome da aba, sem acento', () => {
    expect(buildTransactionsCsvFileName('2026-12', 'salary_in')).toBe('extrato-2026-12-salario.csv')
    expect(buildTransactionsCsvFileName('2026-12', 'salary_out')).toBe('extrato-2026-12-saidas-salario.csv')
    expect(buildTransactionsCsvFileName('2026-01', 'business_expense')).toBe('extrato-2026-01-marcenaria.csv')
  })
})
