import { createGameShellMarkup } from './game-shell.ts'
import './style.css'

document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
  ${createGameShellMarkup()}
`
