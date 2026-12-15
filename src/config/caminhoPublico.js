// O contêiner define a base antes de servir o HTML. No desenvolvimento, ela é a raiz.
export const caminhoPublico = new URL(document.baseURI).pathname.replace(/\/$/, '')
