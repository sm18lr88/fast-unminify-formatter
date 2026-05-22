/* global Buffer, console, process */

import fs from "node:fs/promises";
import path from "node:path";

const packageJson = JSON.parse(await fs.readFile("package.json", "utf8"));
const outputPath = parseOutputPath(process.argv.slice(2)) ?? `${packageJson.name}-${packageJson.version}.vsix`;

await fs.rm(outputPath, { force: true });

const entries = [
  textEntry("[Content_Types].xml", contentTypesXml()),
  textEntry("extension.vsixmanifest", manifestXml(packageJson)),
  ...(await extensionEntries(packageJson.files ?? []))
];

await fs.writeFile(outputPath, createZip(entries));
console.log(`Created ${outputPath}`);

function parseOutputPath(args) {
  const outputIndex = args.indexOf("--out");
  if (outputIndex === -1) {
    return undefined;
  }

  const value = args[outputIndex + 1];
  if (!value) {
    throw new Error("Missing value for --out.");
  }

  return value;
}

async function extensionEntries(files) {
  const collected = [];
  for (const file of files) {
    const stat = await fs.stat(file);
    if (stat.isDirectory()) {
      collected.push(...(await directoryEntries(file, `extension/${file}`)));
      continue;
    }

    collected.push(await fileEntry(file, `extension/${file}`));
  }

  return collected.sort((a, b) => a.name.localeCompare(b.name));
}

async function directoryEntries(sourceDirectory, archiveDirectory) {
  const entries = [];
  const children = await fs.readdir(sourceDirectory, { withFileTypes: true });
  for (const child of children) {
    const sourcePath = path.join(sourceDirectory, child.name);
    const archivePath = `${archiveDirectory}/${child.name}`;
    if (child.isDirectory()) {
      entries.push(...(await directoryEntries(sourcePath, archivePath)));
      continue;
    }

    if (child.isFile()) {
      entries.push(await fileEntry(sourcePath, archivePath));
    }
  }

  return entries;
}

async function fileEntry(sourcePath, archivePath) {
  return zipEntry(archivePath, await fs.readFile(sourcePath));
}

function textEntry(name, content) {
  return zipEntry(name, Buffer.from(content, "utf8"));
}

function zipEntry(name, data) {
  return {
    name: name.replaceAll("\\", "/"),
    data,
    crc: crc32(data),
    size: data.length
  };
}

function createZip(entries) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const entry of entries) {
    const name = Buffer.from(entry.name, "utf8");
    const localHeader = Buffer.alloc(30 + name.length);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0x0800, 6);
    localHeader.writeUInt16LE(0, 8);
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0, 12);
    localHeader.writeUInt32LE(entry.crc, 14);
    localHeader.writeUInt32LE(entry.size, 18);
    localHeader.writeUInt32LE(entry.size, 22);
    localHeader.writeUInt16LE(name.length, 26);
    localHeader.writeUInt16LE(0, 28);
    name.copy(localHeader, 30);

    const centralHeader = Buffer.alloc(46 + name.length);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0x0800, 8);
    centralHeader.writeUInt16LE(0, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0, 14);
    centralHeader.writeUInt32LE(entry.crc, 16);
    centralHeader.writeUInt32LE(entry.size, 20);
    centralHeader.writeUInt32LE(entry.size, 24);
    centralHeader.writeUInt16LE(name.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);
    name.copy(centralHeader, 46);

    localParts.push(localHeader, entry.data);
    centralParts.push(centralHeader);
    offset += localHeader.length + entry.data.length;
  }

  const centralDirectory = Buffer.concat(centralParts);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(0, 4);
  end.writeUInt16LE(0, 6);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralDirectory.length, 12);
  end.writeUInt32LE(offset, 16);
  end.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDirectory, end]);
}

function crc32(buffer) {
  const table = crcTable();
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc = (crc >>> 8) ^ table[(crc ^ byte) & 0xff];
  }

  return (crc ^ 0xffffffff) >>> 0;
}

function crcTable() {
  if (!crcTable.cached) {
    crcTable.cached = Array.from({ length: 256 }, (_, index) => {
      let value = index;
      for (let bit = 0; bit < 8; bit += 1) {
        value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
      }

      return value >>> 0;
    });
  }

  return crcTable.cached;
}

function contentTypesXml() {
  return `<?xml version="1.0" encoding="utf-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="json" ContentType="application/json"/>
  <Default Extension="js" ContentType="application/javascript"/>
  <Default Extension="md" ContentType="text/markdown"/>
  <Default Extension="txt" ContentType="text/plain"/>
  <Default Extension="vsixmanifest" ContentType="text/xml"/>
  <Default Extension="wasm" ContentType="application/wasm"/>
</Types>
`;
}

function manifestXml(manifest) {
  return `<?xml version="1.0" encoding="utf-8"?>
<PackageManifest Version="2.0.0" xmlns="http://schemas.microsoft.com/developer/vsx-schema/2011">
  <Metadata>
    <Identity Language="en-US" Id="${escapeXml(manifest.name)}" Version="${escapeXml(manifest.version)}" Publisher="${escapeXml(manifest.publisher)}"/>
    <DisplayName>${escapeXml(manifest.displayName)}</DisplayName>
    <Description xml:space="preserve">${escapeXml(manifest.description)}</Description>
    <Categories>${escapeXml((manifest.categories ?? []).join(","))}</Categories>
    <GalleryFlags>Public</GalleryFlags>
    <Properties>
      <Property Id="Microsoft.VisualStudio.Code.Engine" Value="${escapeXml(manifest.engines?.vscode ?? "*")}"/>
    </Properties>
  </Metadata>
  <Installation>
    <InstallationTarget Id="Microsoft.VisualStudio.Code"/>
  </Installation>
  <Dependencies/>
  <Assets>
    <Asset Type="Microsoft.VisualStudio.Code.Manifest" Path="extension/package.json" Addressable="true"/>
    <Asset Type="Microsoft.VisualStudio.Code.Readme" Path="extension/README.md" Addressable="true"/>
    <Asset Type="Microsoft.VisualStudio.Code.License" Path="extension/LICENSE" Addressable="true"/>
  </Assets>
</PackageManifest>
`;
}

function escapeXml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}
