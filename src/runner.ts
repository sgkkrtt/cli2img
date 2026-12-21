import { spawn } from 'node:child_process';

export interface CommandResult {
  command: string;
  stdout: string;
  stderr: string;
  output: string;
  exitCode: number;
}

/**
 * Executes a shell command while preserving ANSI color output,
 * capturing stdout, stderr, combined output, and exit code.
 */
export function runCommand(cmd: string): Promise<CommandResult> {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, {
      shell: true,
      env: {
        ...process.env,
        FORCE_COLOR: '1',
        CLICOLOR_FORCE: '1',
        COLORTERM: 'truecolor',
      },
    });

    const stdoutChunks: Buffer[] = [];
    const stderrChunks: Buffer[] = [];
    const combinedChunks: Buffer[] = [];

    child.stdout?.on('data', (chunk: Buffer) => {
      stdoutChunks.push(chunk);
      combinedChunks.push(chunk);
    });

    child.stderr?.on('data', (chunk: Buffer) => {
      stderrChunks.push(chunk);
      combinedChunks.push(chunk);
    });

    child.on('error', (error) => {
      reject(error);
    });

    child.on('close', (code) => {
      resolve({
        command: cmd,
        stdout: Buffer.concat(stdoutChunks).toString('utf8'),
        stderr: Buffer.concat(stderrChunks).toString('utf8'),
        output: Buffer.concat(combinedChunks).toString('utf8'),
        exitCode: code ?? 1,
      });
    });
  });
}
