export const macos4B2054ATk30x20Setup = `#!/bin/zsh
# TK Mobile Service — 4BARCODE 4B-2054A / macOS queue and paper setup
# Registers the detected USB printer and fixes 30 x 20 mm orientation defaults.
set -eu

paper_key="TK_30x20"
paper_name="TK 30x20"
queue_name="TK_4BARCODE_4B_2054A"
queue_display_name="TK 4BARCODE 4B-2054A"
ppd_source="/etc/cups/ppd/_4BARCODE_4B_2054A.ppd"
preferences_dir="$HOME/Library/Preferences"
preferences_file="$preferences_dir/com.apple.print.custompapers.plist"
backup_dir="$HOME/Library/Application Support/TK Mobile Service/Printer Presets"
working_file="$(mktemp "\${TMPDIR:-/tmp}/tk-30x20.XXXXXX.plist")"

cleanup() {
  rm -f "$working_file"
}
trap cleanup EXIT

mkdir -p "$preferences_dir" "$backup_dir"
if [[ -f "$preferences_file" ]]; then
  timestamp="$(date +%Y%m%d-%H%M%S)"
  cp "$preferences_file" "$backup_dir/com.apple.print.custompapers-\${timestamp}.plist"
  cp "$preferences_file" "$working_file"
else
  cat > "$working_file" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict/>
</plist>
PLIST
fi

/usr/libexec/PlistBuddy -c "Delete :\${paper_key}" "$working_file" >/dev/null 2>&1 || true
/usr/libexec/PlistBuddy -c "Add :\${paper_key} dict" "$working_file"
/usr/libexec/PlistBuddy -c "Add :\${paper_key}:bottom real 0" "$working_file"
/usr/libexec/PlistBuddy -c "Add :\${paper_key}:custom bool true" "$working_file"
/usr/libexec/PlistBuddy -c "Add :\${paper_key}:height real 56.692913" "$working_file"
/usr/libexec/PlistBuddy -c "Add :\${paper_key}:id string \${paper_key}" "$working_file"
/usr/libexec/PlistBuddy -c "Add :\${paper_key}:left real 0" "$working_file"
/usr/libexec/PlistBuddy -c "Add :\${paper_key}:name string \${paper_name}" "$working_file"
/usr/libexec/PlistBuddy -c "Add :\${paper_key}:printer string \${queue_display_name}" "$working_file"
/usr/libexec/PlistBuddy -c "Add :\${paper_key}:right real 0" "$working_file"
/usr/libexec/PlistBuddy -c "Add :\${paper_key}:top real 0" "$working_file"
/usr/libexec/PlistBuddy -c "Add :\${paper_key}:width real 85.039370" "$working_file"
/usr/bin/plutil -lint "$working_file" >/dev/null
/usr/bin/defaults import com.apple.print.custompapers "$working_file"

if [[ ! -f "$ppd_source" ]]; then
  /usr/bin/osascript -e 'display alert "ไม่พบไดรเวอร์ 4BARCODE" message "กรุณาติดตั้งไดรเวอร์ 4B-2054A ก่อน แล้วเปิดตัวตั้งค่านี้อีกครั้ง" as critical'
  exit 1
fi

echo "กรุณาใส่รหัสผ่านผู้ดูแล iMac เพื่อสร้างคิวเครื่องพิมพ์"
/usr/bin/sudo -v

if ! /usr/bin/arch -x86_64 /usr/bin/true >/dev/null 2>&1; then
  echo "กำลังติดตั้ง Rosetta สำหรับไดรเวอร์ 4BARCODE..."
  /usr/bin/sudo /usr/sbin/softwareupdate --install-rosetta --agree-to-license
fi

device_uri="$(
  /usr/bin/sudo /usr/sbin/lpinfo -v 2>/dev/null |
    /usr/bin/awk 'tolower($0) ~ /(4barcode|4b-2054a|2054a)/ && $2 ~ /^usb:/ { print $2; exit }'
)"

if [[ -z "$device_uri" ]]; then
  /usr/bin/osascript -e 'display alert "ไม่พบการเชื่อมต่อ USB ของ 4B-2054A" message "ถอดและเสียบสาย USB ใหม่ เปิดเครื่องพิมพ์ แล้วเปิดตัวตั้งค่านี้อีกครั้ง" as critical'
  exit 1
fi

/usr/bin/sudo /usr/sbin/lpadmin \
  -p "$queue_name" \
  -E \
  -v "$device_uri" \
  -P "$ppd_source" \
  -D "$queue_display_name" \
  -L "TK Mobile Service" \
  -o printer-is-shared=false \
  -o PageSize=Custom.30x20mm \
  -o Rotate=0
/usr/bin/sudo /usr/sbin/cupsenable "$queue_name"
/usr/bin/sudo /usr/sbin/cupsaccept "$queue_name"
/usr/bin/sudo /usr/sbin/lpadmin -d "$queue_name"

/usr/bin/lpoptions -d "$queue_name"
/usr/bin/lpoptions -p "$queue_name" \
  -o media=Custom.30x20mm \
  -o PageSize=Custom.30x20mm \
  -o Rotate=0 \
  -o orientation-requested=3

if ! /usr/bin/lpstat -p "$queue_name" >/dev/null 2>&1; then
  /usr/bin/osascript -e 'display alert "สร้างคิวเครื่องพิมพ์ไม่สำเร็จ" message "กรุณาส่งภาพหน้าต่าง Terminal ให้ผู้ดูแลระบบ" as critical'
  exit 1
fi

/usr/bin/osascript -e 'display notification "สร้างคิว TK 4BARCODE และตั้งกระดาษ 30x20 แบบไม่หมุนแล้ว เปิด Chrome ใหม่ก่อนพิมพ์" with title "TK Mobile Service"'
echo "พร้อมใช้งาน: TK_4BARCODE_4B_2054A / Custom.30x20mm / Rotate=0"
`;

function crc32(buffer) {
  let value = 0xffffffff;
  for (const byte of buffer) {
    value ^= byte;
    for (let bit = 0; bit < 8; bit += 1) value = (value >>> 1) ^ (value & 1 ? 0xedb88320 : 0);
  }
  return (value ^ 0xffffffff) >>> 0;
}

// Store, rather than compress, one executable .command file. The Unix mode is
// retained in the central directory so Archive Utility extracts it runnable.
export function macos4B2054ATk30x20InstallerZip() {
  const filename = Buffer.from("TK-30x20-4B-2054A.command", "utf8");
  const content = Buffer.from(macos4B2054ATk30x20Setup, "utf8");
  const checksum = crc32(content);
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(20, 4);
  local.writeUInt16LE(0x0800, 6);
  local.writeUInt32LE(checksum, 14);
  local.writeUInt32LE(content.length, 18);
  local.writeUInt32LE(content.length, 22);
  local.writeUInt16LE(filename.length, 26);

  const directory = Buffer.alloc(46);
  directory.writeUInt32LE(0x02014b50, 0);
  directory.writeUInt16LE(0x0314, 4);
  directory.writeUInt16LE(20, 6);
  directory.writeUInt16LE(0x0800, 8);
  directory.writeUInt32LE(checksum, 16);
  directory.writeUInt32LE(content.length, 20);
  directory.writeUInt32LE(content.length, 24);
  directory.writeUInt16LE(filename.length, 28);
  directory.writeUInt32LE((0o100755 << 16) >>> 0, 38);

  const directoryOffset = local.length + filename.length + content.length;
  const directoryLength = directory.length + filename.length;
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(1, 8);
  end.writeUInt16LE(1, 10);
  end.writeUInt32LE(directoryLength, 12);
  end.writeUInt32LE(directoryOffset, 16);
  return Buffer.concat([local, filename, content, directory, filename, end]);
}
