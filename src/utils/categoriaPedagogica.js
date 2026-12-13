export const NAO_ORTOGRAFICO = 'NAO_ORTOGRAFICO'
export const ORTOGRAFICO_PERSONALIZADO = 'ORTOGRAFICO_PERSONALIZADO'

export function categoriaPersonalizada(codigo) {
  return codigo === NAO_ORTOGRAFICO || codigo === ORTOGRAFICO_PERSONALIZADO
}

export function categoriaParaEditar(categoria) {
  return {
    codigo: categoria?.codigo || '',
    nome: categoriaPersonalizada(categoria?.codigo) ? categoria.nome ?? '' : ''
  }
}

export function categoriaValida({ codigo, nome }) {
  return Boolean(codigo && (!categoriaPersonalizada(codigo) || (nome.trim() && nome.trim().length <= 200)))
}

export function categoriaParaSalvar({ codigo, nome }) {
  return categoriaPersonalizada(codigo) ? { codigo, nome: nome.trim() } : { codigo }
}

export function rotuloCategoriaPedagogica(categoria) {
  if (!categoria) return 'Sem categoria mapeada'
  return categoria.familia ? `${categoria.familia} · ${categoria.nome}` : categoria.nome
}
