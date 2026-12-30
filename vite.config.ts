import { defineConfig } from 'vite'
import preact from '@preact/preset-vite'

// base './' — сайт работает по любому адресу, в том числе во вложенной папке.
export default defineConfig({
  base: './',
  plugins: [preact()],
  build: { target: ['es2021', 'safari15'], modulePreload: false },
})
