export function tipoAtivacao(hash: string) {
  const tipo = new URLSearchParams(hash.replace(/^#/, '')).get('type')
  return tipo === 'invite' || tipo === 'recovery' ? tipo : null
}
