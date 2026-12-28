export const limiteFoto = 500_000
const formatos = ['image/jpeg', 'image/png', 'image/webp']

export async function prepararFoto(arquivo: File): Promise<Blob> {
  if (!formatos.includes(arquivo.type)) throw new Error('Escolha uma foto JPEG, PNG ou WebP.')
  if (arquivo.size > 20_000_000) throw new Error('Escolha uma foto de até 20 MB.')
  const url = URL.createObjectURL(arquivo)
  const imagem = new Image()
  try {
    imagem.src = url
    await imagem.decode()
    let escala = Math.min(1, 1600 / Math.max(imagem.naturalWidth, imagem.naturalHeight))
    for (let rodada = 0; rodada < 5; rodada += 1) {
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(imagem.naturalWidth * escala))
      canvas.height = Math.max(1, Math.round(imagem.naturalHeight * escala))
      const contexto = canvas.getContext('2d')
      if (!contexto) throw new Error('Não foi possível preparar a foto neste navegador.')
      contexto.fillStyle = '#fff'
      contexto.fillRect(0, 0, canvas.width, canvas.height)
      contexto.drawImage(imagem, 0, 0, canvas.width, canvas.height)
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.8 - rodada * 0.1))
      if (blob && blob.size <= limiteFoto && blob.type === 'image/jpeg') return blob
      escala *= 0.72
    }
    throw new Error('Não foi possível reduzir a foto. Escolha outra imagem.')
  } catch (erro) {
    if (erro instanceof Error && erro.name !== 'EncodingError') throw erro
    throw new Error('Não foi possível abrir essa imagem. Escolha outra foto.', { cause: erro })
  } finally {
    URL.revokeObjectURL(url)
  }
}
