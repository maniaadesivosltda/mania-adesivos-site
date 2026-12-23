// Importado logo depois dos estilos de cada página (menos a inicial, que tem a tela com a logo em
// componentes/splash.js). O <head> de cada página esconde tudo com a classe "carregando" até aqui,
// para a página nunca aparecer sem o CSS (no modo de desenvolvimento o CSS chega pelo JavaScript).
document.documentElement.classList.remove('carregando')
import './tema.js'
import './lista-suspensa.js'
