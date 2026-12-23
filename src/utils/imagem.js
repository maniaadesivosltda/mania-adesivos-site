// Reduz uma foto no navegador antes de enviar (menos espaço no banco e envio mais rápido).

/** Devolve um Blob JPEG com o lado maior em até `ladoMaximo` px. Também remove os metadados (ex.: localização). */
export async function reduzirFoto(arquivo, ladoMaximo = 1280, qualidade = 0.82) {
  const bitmap = await createImageBitmap(arquivo)
  const escala = Math.min(1, ladoMaximo / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * escala)
  canvas.height = Math.round(bitmap.height * escala)
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close?.()
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Não foi possível ler a foto.'))), 'image/jpeg', qualidade))
}

export const blobParaDataUrl = (blob) => new Promise((resolve, reject) => {
  const leitor = new FileReader()
  leitor.onload = () => resolve(leitor.result)
  leitor.onerror = () => reject(new Error('Não foi possível ler a foto.'))
  leitor.readAsDataURL(blob)
})

/** Foto de perfil: recorte quadrado do centro, `lado` px, JPEG. */
export async function fotoQuadrada(arquivo, lado = 320, qualidade = 0.85) {
  const bitmap = await createImageBitmap(arquivo)
  const menor = Math.min(bitmap.width, bitmap.height)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = lado
  canvas.getContext('2d').drawImage(bitmap, (bitmap.width - menor) / 2, (bitmap.height - menor) / 2, menor, menor, 0, 0, lado, lado)
  bitmap.close?.()
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Não foi possível ler a foto.'))), 'image/jpeg', qualidade))
}
