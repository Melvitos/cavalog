export function isHeicFile(file) {
  const name = file.name?.toLowerCase() ?? ''
  const type = file.type?.toLowerCase() ?? ''
  return (
    type === 'image/heic' ||
    type === 'image/heif' ||
    name.endsWith('.heic') ||
    name.endsWith('.heif')
  )
}

export async function convertHeicToJpeg(file) {
  const { default: heic2any } = await import('heic2any')
  const converted = await heic2any({
    blob: file,
    toType: 'image/jpeg',
    quality: 0.8,
  })

  return Array.isArray(converted) ? converted[0] : converted
}
