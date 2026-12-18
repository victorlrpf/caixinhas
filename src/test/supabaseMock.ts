import { vi } from 'vitest'

type Result = { data?: unknown; error?: unknown; count?: number | null }

/**
 * Imitação do cliente do Supabase: cada .from() devolve uma consulta encadeável que
 * guarda os métodos chamados e, ao ser aguardada, devolve o resultado configurado.
 */
export function createSupabaseMock() {
  const calls: { table: string; method: string; args: unknown[] }[] = []
  const results: Result[] = []
  const byTable = new Map<string, Result | ((calls: unknown[][]) => Result)>()
  let fallback: Result = { data: [], error: null }

  function query(table: string) {
    const own: unknown[][] = []
    const target: Record<string, unknown> = {}
    const proxy: unknown = new Proxy(target, {
      get(_t, prop: string) {
        if (prop === 'then') {
          const fixed = byTable.get(table)
          const result =
            (typeof fixed === 'function' ? fixed(own) : fixed) ?? results.shift() ?? fallback
          return (resolve: (r: Result) => unknown) =>
            resolve({ data: null, error: null, count: null, ...result })
        }
        return (...args: unknown[]) => {
          calls.push({ table, method: prop, args })
          own.push([prop, ...args])
          return proxy
        }
      },
    })
    return proxy
  }

  const rpcResults = new Map<string, Result>()
  const client = {
    from: vi.fn((table: string) => {
      calls.push({ table, method: 'from', args: [table] })
      return query(table)
    }),
    rpc: vi.fn(async (name: string, args?: unknown) => {
      calls.push({ table: `rpc:${name}`, method: 'rpc', args: args === undefined ? [] : [args] })
      return { data: null, error: null, ...rpcResults.get(`rpc:${name}`) }
    }),
    functions: {
      invoke: vi.fn(async (name: string, options?: unknown) => {
        calls.push({ table: `fn:${name}`, method: 'invoke', args: [options] })
        return { data: null, error: null, ...rpcResults.get(`fn:${name}`) }
      }),
    },
  }

  return {
    client,
    calls,
    /** Próximos resultados, em ordem (um por consulta aguardada) */
    willReturn(...r: Result[]) {
      results.push(...r)
    },
    /** Resultado fixo de uma tabela; pode ser uma função dos métodos chamados na consulta */
    forTable(table: string, r: Result | ((calls: unknown[][]) => Result)) {
      byTable.set(table, r)
    },
    /** Resultado de uma função do banco (rpc) */
    forRpc(name: string, r: Result) {
      rpcResults.set(`rpc:${name}`, r)
    },
    /** Resultado de uma Edge Function */
    forFunction(name: string, r: Result) {
      rpcResults.set(`fn:${name}`, r)
    },
    setFallback(r: Result) {
      fallback = r
    },
    reset() {
      calls.length = 0
      results.length = 0
      byTable.clear()
      rpcResults.clear()
      client.rpc.mockClear()
      client.functions.invoke.mockClear()
      fallback = { data: [], error: null }
      client.from.mockClear()
    },
    /** Métodos chamados numa tabela, como [método, ...argumentos] */
    callsOn(table: string) {
      return calls.filter((c) => c.table === table).map((c) => [c.method, ...c.args])
    },
  }
}
