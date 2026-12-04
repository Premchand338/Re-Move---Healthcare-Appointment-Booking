import app from './app'

const port = Number(process.env.PORT ?? 4000)

const server = app.listen(port, '0.0.0.0', () => {
  console.log(`API running on port ${port}`)
})

server.on('error', (err: NodeJS.ErrnoException) => {
  console.error('Server failed to start:', err.code, err.message)
  process.exit(1)
})
