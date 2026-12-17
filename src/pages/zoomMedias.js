export function limiterPositionMedia(position, zoom, fenetre, image) {
  if (!image.largeur || !image.hauteur || !fenetre.width || !fenetre.height) return { x: 0, y: 0 }
  const ratio = Math.min(fenetre.width / image.largeur, fenetre.height / image.hauteur)
  const limiteX = Math.max(0, (image.largeur * ratio * zoom - fenetre.width) / 2)
  const limiteY = Math.max(0, (image.hauteur * ratio * zoom - fenetre.height) / 2)
  return {
    x: limiteX ? Math.max(-limiteX, Math.min(limiteX, position.x)) : 0,
    y: limiteY ? Math.max(-limiteY, Math.min(limiteY, position.y)) : 0,
  }
}

export function positionZoomMedia(position, zoomInitial, zoom, depart, arrivee, fenetre, image) {
  const centreX = fenetre.left + fenetre.width / 2
  const centreY = fenetre.top + fenetre.height / 2
  const ratio = zoom / zoomInitial
  return limiterPositionMedia({
    x: arrivee.x - centreX - (depart.x - centreX - position.x) * ratio,
    y: arrivee.y - centreY - (depart.y - centreY - position.y) * ratio,
  }, zoom, fenetre, image)
}
