import { spawn } from 'node:child_process'

function windowHandleId(handle: Buffer): string {
  if (handle.byteLength >= 8) {
    return handle.readBigUInt64LE(0).toString()
  }

  return handle.readUInt32LE(0).toString()
}

export function revealMpvChildWindow(parentHandle: Buffer): void {
  if (process.platform !== 'win32') {
    return
  }

  const parentWindowId = windowHandleId(parentHandle)
  const script = `
$parent = [IntPtr]::new([int64]'${parentWindowId}')
Add-Type @"
using System;
using System.Text;
using System.Runtime.InteropServices;
public static class MovlyWin32 {
  public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);
  [DllImport("user32.dll")] public static extern bool EnumChildWindows(IntPtr hWndParent, EnumWindowsProc lpEnumFunc, IntPtr lParam);
  [DllImport("user32.dll")] public static extern int GetClassName(IntPtr hWnd, StringBuilder text, int count);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags);
  public static string Class(IntPtr hWnd) {
    var buffer = new StringBuilder(256);
    GetClassName(hWnd, buffer, buffer.Capacity);
    return buffer.ToString();
  }
}
"@
$mpvChild = [IntPtr]::Zero
$d3dChild = [IntPtr]::Zero
[MovlyWin32]::EnumChildWindows($parent, {
  param($child, $unused)
  $className = [MovlyWin32]::Class($child)
  if ($className -eq 'mpv') { $script:mpvChild = $child }
  if ($className -eq 'Intermediate D3D Window') { $script:d3dChild = $child }
  return $true
}, [IntPtr]::Zero) | Out-Null
if ($d3dChild -ne [IntPtr]::Zero) {
  [MovlyWin32]::ShowWindow($d3dChild, 0) | Out-Null
}
if ($mpvChild -ne [IntPtr]::Zero) {
  [MovlyWin32]::SetWindowPos($mpvChild, [IntPtr]::Zero, 0, 0, 0, 0, 0x0013) | Out-Null
}
`

  const child = spawn('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', script], {
    windowsHide: true,
    stdio: 'ignore'
  })
  child.unref()
}
