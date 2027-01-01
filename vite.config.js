import { readFileSync } from 'node:fs'

// Embutir os recursos permite abrir o HTML direto do disco, sem iniciar um servidor.
const asset = (name, type) =>
  'data:' + type + ';base64,' + readFileSync('public/' + name).toString('base64')

export default {
  base: './',
  server: { watch: { ignored: ['**/.qa/**'] } },
  build: { target: 'es2020', modulePreload: false, chunkSizeWarningLimit: 650 },
  plugins: [{
    name: 'via-solar-entry',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        return html.replace(/<script id="local-launch">[\s\S]*?<\/script>/,
          '<script type="module" src="./src/main.ts"></script>')
      }
    }
  }, {
    name: 'via-solar-offline',
    apply: 'build',
    enforce: 'post',
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const page = bundle['index.html']
        let html = String(page.source)
          .replaceAll('./sol.svg', asset('sol.svg', 'image/svg+xml'))
        const scripts = Object.values(bundle).filter(item => item.type === 'chunk')
        if (scripts.length !== 1 || scripts[0].imports.length || scripts[0].dynamicImports.length) {
          this.error('A versão offline precisa de um único módulo JavaScript.')
        }
        const js = scripts[0]
        html = html.replace(/<script [^>]*src="[^"]+\.js"[^>]*><\/script>/, () =>
          '<script type="module">' + js.code.replace(/<\/script/gi, '<\\/script') + '</script>')
        html = html.replace(/<link [^>]*href="\.\/([^"]+\.css)"[^>]*>/, (_, name) => {
          const css = String(bundle[name].source).replaceAll('../inter.woff2', asset('inter.woff2', 'font/woff2'))
          delete bundle[name]
          return '<style>' + css + '</style>'
        })
        if (!html.includes('<script type="module">') || !html.includes('data:font/woff2') || html.includes('id="local-launch"')) {
          this.error('Falha ao incorporar os recursos no HTML offline.')
        }
        delete bundle[js.fileName]
        const notices = ['THREE', 'INTER'].map(name => readFileSync('public/' + name + '-LICENSE.txt', 'utf8'))
        page.source = html + '\n<!--\n' + notices.join('\n').replaceAll('--', '—') + '\n-->\n'
      }
    }
  }]
}
