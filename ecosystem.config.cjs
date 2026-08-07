module.exports = {
  apps: [
    {
      name: 'boi-vandar-server',
      cwd: '/home/user/webapp/server',
      script: 'src/app.js',
      interpreter: 'node',
      env: { NODE_ENV: 'development' },
      watch: false,
      instances: 1,
      exec_mode: 'fork',
    },
    {
      name: 'boi-vandar-client',
      cwd: '/home/user/webapp/client',
      script: 'npx',
      args: 'vite --host 0.0.0.0 --port 3000',
      env: { NODE_ENV: 'development' },
      watch: false,
      instances: 1,
      exec_mode: 'fork',
    },
  ],
}
