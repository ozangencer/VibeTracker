import { defineConfig, Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'
import { spawn } from 'child_process'

function syncApiPlugin(): Plugin {
  return {
    name: 'sync-api',
    configureServer(server) {
      server.middlewares.use('/api/sync', (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405
          res.end(JSON.stringify({ error: 'Method not allowed' }))
          return
        }

        res.setHeader('Content-Type', 'application/json')

        const syncProcess = spawn('node', ['scripts/sync-git-data.js'], {
          cwd: process.cwd(),
          stdio: ['ignore', 'pipe', 'pipe'],
        })

        let output = ''
        let errorOutput = ''

        syncProcess.stdout.on('data', (data) => {
          output += data.toString()
        })

        syncProcess.stderr.on('data', (data) => {
          errorOutput += data.toString()
        })

        syncProcess.on('close', (code) => {
          if (code === 0) {
            res.statusCode = 200
            res.end(JSON.stringify({ success: true, output }))
          } else {
            res.statusCode = 500
            res.end(JSON.stringify({ success: false, error: errorOutput || output }))
          }
        })

        syncProcess.on('error', (err) => {
          res.statusCode = 500
          res.end(JSON.stringify({ success: false, error: err.message }))
        })
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), syncApiPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
})
