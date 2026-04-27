import { execFile } from 'child_process';
import { promisify } from 'util';

const execFileAsync = promisify(execFile);

type ExecFileError = NodeJS.ErrnoException & {
  stderr?: string;
  stdout?: string;
};

/**
 * 本机目录选择器服务
 * 通过原生对话框返回本机绝对路径
 */
export class DirectoryPickerService {
  async selectDirectory(prompt = '请选择发票源目录'): Promise<string | null> {
    switch (process.platform) {
      case 'darwin':
        return this.selectOnMac(prompt);
      case 'win32':
        return this.selectOnWindows(prompt);
      case 'linux':
        return this.selectOnLinux(prompt);
      default:
        throw new Error(`当前平台暂不支持目录选择: ${process.platform}`);
    }
  }

  private async selectOnMac(prompt: string): Promise<string | null> {
    try {
      const { stdout } = await execFileAsync('osascript', [
        '-e',
        `POSIX path of (choose folder with prompt "${this.escapeAppleScript(prompt)}")`,
      ]);

      return this.normalizeSelectedPath(stdout);
    } catch (error) {
      return this.handleSelectionError(error, '打开 macOS 目录选择器失败');
    }
  }

  private async selectOnWindows(prompt: string): Promise<string | null> {
    const script = [
      'Add-Type -AssemblyName System.Windows.Forms',
      '$dialog = New-Object System.Windows.Forms.FolderBrowserDialog',
      `$dialog.Description = '${this.escapePowerShell(prompt)}'`,
      'if ($dialog.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK) { Write-Output $dialog.SelectedPath }',
    ].join('; ');

    try {
      const { stdout } = await execFileAsync('powershell.exe', [
        '-NoProfile',
        '-STA',
        '-Command',
        script,
      ]);

      return this.normalizeSelectedPath(stdout);
    } catch (error) {
      return this.handleSelectionError(error, '打开 Windows 目录选择器失败');
    }
  }

  private async selectOnLinux(prompt: string): Promise<string | null> {
    const pickers = [
      {
        command: 'zenity',
        args: ['--file-selection', '--directory', `--title=${prompt}`],
      },
      {
        command: 'kdialog',
        args: ['--getexistingdirectory', '.', '--title', prompt],
      },
    ];

    for (const picker of pickers) {
      try {
        const { stdout } = await execFileAsync(picker.command, picker.args);
        return this.normalizeSelectedPath(stdout);
      } catch (error) {
        if (this.isCommandMissing(error)) {
          continue;
        }

        if (this.isUserCancelled(error)) {
          return null;
        }

        throw new Error(`打开 Linux 目录选择器失败: ${this.getErrorMessage(error)}`);
      }
    }

    throw new Error('未找到可用的目录选择器，请安装 zenity 或 kdialog');
  }

  private normalizeSelectedPath(rawPath: string): string | null {
    const selectedPath = rawPath.trim();
    return selectedPath ? selectedPath : null;
  }

  private handleSelectionError(error: unknown, fallbackMessage: string): null {
    if (this.isUserCancelled(error)) {
      return null;
    }

    throw new Error(`${fallbackMessage}: ${this.getErrorMessage(error)}`);
  }

  private isUserCancelled(error: unknown): boolean {
    const message = this.getErrorMessage(error).toLowerCase();

    return (
      message.includes('user canceled') ||
      message.includes('user cancelled') ||
      message.includes('cancelled') ||
      message.includes('canceled')
    );
  }

  private isCommandMissing(error: unknown): boolean {
    return (error as ExecFileError)?.code === 'ENOENT';
  }

  private getErrorMessage(error: unknown): string {
    if (typeof error === 'string') {
      return error;
    }

    if (error && typeof error === 'object') {
      const execError = error as ExecFileError;
      return execError.stderr?.trim() || execError.message || '未知错误';
    }

    return '未知错误';
  }

  private escapeAppleScript(value: string): string {
    return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  }

  private escapePowerShell(value: string): string {
    return value.replace(/'/g, "''");
  }
}
