export const WINDOWS_PATH_REGEX = /^[a-zA-Z]:[\/\\](?:[^<>:"|?*\x00-\x1f]+[\/\\])*[^<>:"|?*\x00-\x1f]*$/
export const RESERVED_FILE_NAMES = ['CON', 'PRN', 
'AUX', 'NUL', 'COM1', 'COM2', 'COM3', 'COM4', 'COM5', 
'COM6', 'COM7', 'COM8', 'COM9', 'LPT1', 'LPT2', 'LPT3', 
'LPT4', 'LPT5', 'LPT6', 'LPT7', 'LPT8', 'LPT9'];
export const VALID_WINDOWS_EXTS = ['.exe', '.bat', '.cmd', '.com', '.ps1', '.msi', '.lnk'];
export const VALID_MAC_EXTS = ['.app', '.command', '.tool'];
export const GET_DANGEROUS_BASE_PATHS = (isWindows: boolean, isMac: boolean) => {
    return isWindows ? [
        'c:/windows/system32',
        'c:/windows/syswow64',
        'c:/windows/winsxs',
        'c:/windows/system',
        'c:/windows/boot',
        'c:/windows/recovery',
        'c:/program files/windows defender',
        'c:/program files (x86)/windows defender',
    ] : isMac ? [
        '/system',
        '/library/coreservices',
        '/usr/libexec',
        '/sbin',
    ] : [ // Linux
        '/sbin',
        '/usr/sbin',
        '/boot',
        '/sys',
        '/proc',
    ];
}
export const GET_BLOCKED_EXECUTABLES = (isWindows: boolean, isMac: boolean, isLinux: boolean) => {
    return isWindows ? [
        'cmd.exe',
        'powershell.exe',
        'pwsh.exe',
        'regedit.exe',
        'taskmgr.exe',
        'msconfig.exe',
        'services.exe',
        'svchost.exe',
        'explorer.exe',
        'rundll32.exe',
        'regsvr32.exe',
        'msiexec.exe',
        'wscript.exe',
        'cscript.exe',
        'net.exe',
        'net1.exe',
        'sc.exe',
        'reg.exe',
        'taskkill.exe',
        'shutdown.exe',
        'format.exe',
        'diskpart.exe',
        'bcdedit.exe',
        'netsh.exe',
        'certutil.exe',
    ] : isMac || isLinux ? [
        'rm',
        'dd',
        'mkfs',
        'fdisk',
        'parted',
        'shutdown',
        'reboot',
        'halt',
        'poweroff',
        'kill',
        'killall',
        'pkill',
        'systemctl',
        'launchctl',
    ] : [];
}
export const SUSPICIOUS_PATTERNS = [
    /temp/i,
    /downloads/i,
    /appdata.*local.*temp/i,
];
