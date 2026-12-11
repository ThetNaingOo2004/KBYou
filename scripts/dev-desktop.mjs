import { spawn } from 'node:child_process';
import net from 'node:net';

const PORT = 5179;
const URL = `http://localhost:${PORT}`;

function waitForPort(port, timeoutMs = 20000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const tryConnect = () => {
      const socket = net.createConnection({ port, host: '127.0.0.1' }, () => {
        socket.end();
        resolve();
      });
      socket.on('error', () => {
        if (Date.now() - start > timeoutMs) {
          reject(new Error(`Timed out waiting for Vite on port ${port}`));
          return;
        }
        setTimeout(tryConnect, 200);
      });
    };
    tryConnect();
  });
}

const isWindows = process.platform === 'win32';
const viteProc = spawn(
  isWindows ? 'npx.cmd' : 'npx',
  ['vite', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'],
  { stdio: 'inherit', shell: isWindows }
);

try {
  await waitForPort(PORT);
  const electronProc = spawn(
    isWindows ? 'npx.cmd' : 'npx',
    ['electron', '.'],
    {
      stdio: 'inherit',
      shell: isWindows,
      env: { ...process.env, ELECTRON_START_URL: URL },
    }
  );

  electronProc.on('exit', (code) => {
    viteProc.kill();
    process.exit(code ?? 0);
  });
} catch (err) {
  console.error(err);
  viteProc.kill();
  process.exit(1);
}
