// deviceInfo.js
import os from 'os';
import fs from 'fs';
import path from 'path';

/**
 * Try to read a file that exists on Linux (or macOS) which contains the
 * distribution name / version.  Returns null if it cannot be found.
 */
async function getLinuxDistro() {
  const candidates = [
    '/etc/os-release',           // most modern distros
    '/usr/lib/os-release',
    '/etc/lsb-release',
    '/etc/debian_version',       // Debian‑based fallback
  ];

  for (const file of candidates) {
    try {
      const data = await fs.promises.readFile(file, 'utf8');
      const lines = data.split(/\r?\n/);
      let name, version;

      for (const line of lines) {
        if (/^PRETTY_NAME=/.test(line)) {
          // e.g. PRETTY_NAME="Ubuntu 24.04 LTS"
          return line.split('=', 2)[1].replace(/^"|"$/g, '');
        }
        if (/^NAME=/.test(line)) name = line.split('=', 2)[1].replace(/^"|"$/g, '');
        if (/^VERSION_ID=/.test(line)) version = line.split('=', 2)[1].replace(/^"|"$/g, '');
      }

      // If we only found NAME and VERSION_ID
      if (name && version) return `${name} ${version}`;
    } catch (_) { /* ignore missing file */ }
  }
  return null;
}

/**
 * Return a human‑readable string describing the current device.
 */
export async function getDeviceInfo() {
  const username = os.userInfo().username;
  const hostname = os.hostname();
  
  // OS / distro
  let osPart;
  if (os.platform() === 'win32') {
    osPart = `Windows ${os.release()}`;   // e.g. Windows v20.3.1
  } else if (os.platform() === 'darwin') {
    osPart = `macOS ${os.release()}`;
  } else {
    // Assume Linux / BSD
    const distro = await getLinuxDistro();
    if (distro) {
      osPart = `${distro} (${os.type()} ${os.release().split('.').slice(0,2).join('.')})`;
    } else {
      osPart = `${os.type()} ${os.release()}`;   // fallback to generic kernel name
    }
  }

  const arch = os.arch();            // x64, arm64, etc.
  return `${username}@${hostname}, ${osPart} ${arch}`;
}
console.log(await getDeviceInfo());