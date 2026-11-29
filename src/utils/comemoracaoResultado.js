// O sinal fica em memória para que atualizar ou reabrir a tentativa não repita o efeito.
let tentativaPerfeita = null

export function marcarTentativaPerfeita(id) {
  tentativaPerfeita = id
}

export function consumirTentativaPerfeita(id) {
  const corresponde = tentativaPerfeita !== null && String(tentativaPerfeita) === id
  tentativaPerfeita = null
  return corresponde
}
