import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'

function offline(): Plugin {
  return {
    name: 'pelican-offline',
    apply: 'build',
    writeBundle({ dir }) {
      if (!dir) throw Error('Missing build directory')
      const files = readdirSync(dir, { recursive: true, withFileTypes: true })
        .filter(f => f.isFile() && f.name !== 'sw.js')
        .map(f => join(f.parentPath, f.name).slice(dir.length + 1).replaceAll('\\', '/')).sort()
      const hash = createHash('sha256')
      for (const file of files) hash.update(file).update(readFileSync(join(dir, file)))
      const source = readFileSync('src/offline.js', 'utf8')
      writeFileSync(join(dir, 'sw.js'), [
        "const version = 'pelican-" + hash.digest('hex').slice(0, 16) + "'",
        "const files = " + JSON.stringify(files), source,
      ].join('\n'))
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [vue(), offline()],
  build: {
    target: 'es2023',
    rolldownOptions: {
      output: {
        codeSplitting: { groups: [
          { name: 'graphics', test: /node_modules\/three\// },
          { name: 'physics', test: /node_modules\/@dimforge\// },
          { name: 'world', test: /src\/world\// },
          { name: 'rider', test: /src\/rider\// },
          { name: 'interface', test: /node_modules\/(?:@vue|vue|lucide-vue-next)\// },
        ] },
      },
    },
  },
})
