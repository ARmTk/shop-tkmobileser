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


# Install a narrowly scoped local watcher for TK SHOP raw label jobs only.
helper_dir="$HOME/Library/Application Support/TK Mobile Service/Raw Label Printer"
helper_script="$helper_dir/tk-label-watch.zsh"
daemon_script="$helper_dir/tk-label-daemon.zsh"
launch_agents_dir="$HOME/Library/LaunchAgents"
launch_agent="$launch_agents_dir/com.tkmobileservice.tk-label-printer.plist"
mkdir -p "$helper_dir" "$launch_agents_dir" "$HOME/Downloads/TK-Labels-Printed" "$HOME/Downloads/TK-Labels-Failed"
cat > "$helper_script" <<'HELPER'
#!/bin/zsh
set -u
downloads="$HOME/Downloads"
archive="$downloads/TK-Labels-Printed"
failed="$downloads/TK-Labels-Failed"
state="$HOME/Library/Application Support/TK Mobile Service/Raw Label Printer"
mkdir -p "$archive" "$failed" "$state"
if ! mkdir "$state/lock" 2>/dev/null; then
  exit 0
fi
trap 'rmdir "$state/lock" 2>/dev/null || true' EXIT
for file in "$downloads"/TK-Labels-*.tspl(N); do
  [[ -f "$file" && ! -L "$file" ]] || continue
  size="$(/usr/bin/stat -f %z "$file" 2>/dev/null || echo 0)"
  mtime="$(/usr/bin/stat -f %m "$file" 2>/dev/null || echo 0)"
  now="$(/bin/date +%s)"
  (( now - mtime >= 2 )) || continue
  header="$(/usr/bin/head -n 6 "$file" | /usr/bin/tr -d '\r')"
  expected='SIZE 30 mm,20 mm
GAP 2 mm,0 mm
DIRECTION 1
REFERENCE 0,0
DENSITY 9
CLS'
  if (( size < 4910 || size > 491000 || size % 4910 != 0 )) || [[ "$header" != "$expected" ]]; then
    /bin/mv "$file" "$failed/$(/bin/date +%Y%m%d-%H%M%S)-\${file:t}"
    /usr/bin/osascript -e 'display notification "ไฟล์ฉลากไม่ผ่านการตรวจสอบ จึงไม่พิมพ์" with title "TK SHOP"'
    continue
  fi
  queue=""
  for candidate in _4BARCODE_4B_2054A TK_4BARCODE_4B_2054A; do
    if /usr/bin/lpstat -p "$candidate" >/dev/null 2>&1; then
      queue="$candidate"
      break
    fi
  done
  if [[ -z "$queue" ]]; then
    /bin/mv "$file" "$failed/$(/bin/date +%Y%m%d-%H%M%S)-\${file:t}"
    /usr/bin/osascript -e 'display notification "ไม่พบคิวเครื่องพิมพ์ 4BARCODE" with title "TK SHOP"'
    continue
  fi
  if /usr/bin/lpr -P "$queue" -o raw "$file"; then
    /bin/mv "$file" "$archive/$(/bin/date +%Y%m%d-%H%M%S)-\${file:t}"
    /usr/bin/osascript -e 'display notification "ส่งฉลาก Raw ไปยัง 4BARCODE แล้ว" with title "TK SHOP"'
  else
    /bin/mv "$file" "$failed/$(/bin/date +%Y%m%d-%H%M%S)-\${file:t}"
    /usr/bin/osascript -e 'display notification "ส่งงานพิมพ์ไม่สำเร็จ" with title "TK SHOP"'
  fi
done
HELPER
chmod 700 "$helper_script"
cat > "$daemon_script" <<'DAEMON'
#!/bin/zsh
set -u
state="$HOME/Library/Application Support/TK Mobile Service/Raw Label Printer"
pid_file="$state/daemon.pid"
helper="$state/tk-label-watch.zsh"
mkdir -p "$state"
if [[ -f "$pid_file" ]]; then
  old_pid="$(cat "$pid_file" 2>/dev/null || true)"
  if [[ -n "$old_pid" ]] && kill -0 "$old_pid" 2>/dev/null; then
    exit 0
  fi
fi
echo $$ > "$pid_file"
trap 'rm -f "$pid_file"' EXIT INT TERM
zmodload zsh/zselect
while true; do
  pending=("$HOME/Downloads"/TK-Labels-*.tspl(N))
  if (( \${#pending} > 0 )); then
    "$helper"
  fi
  zselect -t 500
done
DAEMON
chmod 700 "$daemon_script"
cat > "$launch_agent" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>com.tkmobileservice.tk-label-printer</string>
  <key>ProgramArguments</key>
  <array><string>$helper_script</string></array>
  <key>WatchPaths</key>
  <array><string>$HOME/Downloads</string></array>
  <key>RunAtLoad</key>
  <true/>
  <key>ThrottleInterval</key>
  <integer>2</integer>
  <key>StandardOutPath</key>
  <string>$helper_dir/watcher.log</string>
  <key>StandardErrorPath</key>
  <string>$helper_dir/watcher-error.log</string>
</dict>
</plist>
PLIST
/usr/bin/plutil -lint "$launch_agent" >/dev/null
/bin/launchctl bootout "gui/$(id -u)" "$launch_agent" >/dev/null 2>&1 || true
/bin/launchctl bootstrap "gui/$(id -u)" "$launch_agent"
/usr/bin/nohup "$daemon_script" > "$helper_dir/daemon.log" 2> "$helper_dir/daemon-error.log" < /dev/null &

/usr/bin/osascript -e 'display notification "ติดตั้งคิวและตัวช่วยพิมพ์ Raw ของ TK SHOP แล้ว เปิด Chrome ใหม่ก่อนพิมพ์" with title "TK Mobile Service"'
echo "พร้อมใช้งาน: TK SHOP Raw TSPL / 30x20mm / DENSITY 9"
`;

function crc32(buffer) {
  let value = 0xffffffff;
  for (const byte of buffer) {
    value ^= byte;
    for (let bit = 0; bit < 8; bit += 1) value = (value >>> 1) ^ (value & 1 ? 0xedb88320 : 0);
  }
  return (value ^ 0xffffffff) >>> 0;
}

export const macos4B2054ATk30x20GuideHtml = `<!doctype html>
<html lang="th">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>คู่มือติดตั้งเครื่องพิมพ์ TK SHOP บน iMac</title>
  <style>
    body { font: 18px/1.65 -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #17202a; max-width: 760px; margin: 40px auto; padding: 0 24px; }
    h1 { line-height: 1.25; } li { margin: 12px 0; } .note { background: #fff7d6; border-radius: 12px; padding: 16px 20px; }
    code { background: #eef2f7; border-radius: 5px; padding: 2px 6px; }
  </style>
</head>
<body>
  <h1>คู่มือติดตั้งเครื่องพิมพ์ TK SHOP บน iMac</h1>
  <p>ทำครั้งเดียวต่อ iMac จากนั้นกดพิมพ์ฉลากจากหน้าเว็บได้ทันที</p>
  <ol>
    <li>เปิดเครื่อง 4BARCODE 4B-2054A และต่อสาย USB เข้ากับ iMac</li>
    <li>เปิด Chrome เข้า TK SHOP แล้วไปที่หน้า SN ของสินค้า</li>
    <li>กด <strong>ตั้งค่าเครื่องพิมพ์</strong> แล้วกด <strong>ดาวน์โหลดชุดติดตั้ง + คู่มือ</strong></li>
    <li>เปิดโฟลเดอร์ Downloads แล้วดับเบิลคลิกไฟล์ ZIP เพื่อแตกไฟล์</li>
    <li>คลิกขวาไฟล์ <code>TK-30x20-4B-2054A.command</code> เลือก <strong>Open</strong> แล้วกด <strong>Open</strong> อีกครั้ง</li>
    <li>ถ้า Terminal ขอรหัสผ่าน iMac ให้พิมพ์รหัสแล้วกด Enter (ขณะพิมพ์จะไม่เห็นตัวอักษร)</li>
    <li>ถ้า macOS ถามสิทธิ์เข้าถึง Downloads ให้กด <strong>Allow</strong></li>
    <li>ใน Chrome เปิด Settings → Downloads แล้วปิด “ถามตำแหน่งบันทึกไฟล์ก่อนดาวน์โหลด”</li>
    <li>กลับหน้า TK SHOP เลือก SN เพียง 1 รายการ แล้วกด <strong>พิมพ์ฉลาก</strong></li>
  </ol>
  <div class="note"><strong>ถ้าไม่พิมพ์:</strong> กดปุ่ม FEED ที่เครื่อง 1 ครั้ง ตรวจสาย USB แล้วเปิดตัวติดตั้งซ้ำได้โดยไม่ทำให้ข้อมูลร้านหาย</div>
</body>
</html>`;

// Build a store-only ZIP containing the executable installer and an offline guide.
// Unix modes are retained so Archive Utility extracts the .command file runnable.
export function macos4B2054ATk30x20InstallerZip() {
  const entries = [
    {
      filename: Buffer.from("TK-30x20-4B-2054A.command", "utf8"),
      content: Buffer.from(macos4B2054ATk30x20Setup, "utf8"),
      mode: 0o100755,
    },
    {
      filename: Buffer.from("TK-SHOP-iMac-Guide.html", "utf8"),
      content: Buffer.from(macos4B2054ATk30x20GuideHtml, "utf8"),
      mode: 0o100644,
    },
  ];
  const localParts = [];
  const directoryParts = [];
  let localOffset = 0;
  for (const entry of entries) {
    const checksum = crc32(entry.content);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt32LE(checksum, 14);
    local.writeUInt32LE(entry.content.length, 18);
    local.writeUInt32LE(entry.content.length, 22);
    local.writeUInt16LE(entry.filename.length, 26);
    localParts.push(local, entry.filename, entry.content);

    const directory = Buffer.alloc(46);
    directory.writeUInt32LE(0x02014b50, 0);
    directory.writeUInt16LE(0x0314, 4);
    directory.writeUInt16LE(20, 6);
    directory.writeUInt16LE(0x0800, 8);
    directory.writeUInt32LE(checksum, 16);
    directory.writeUInt32LE(entry.content.length, 20);
    directory.writeUInt32LE(entry.content.length, 24);
    directory.writeUInt16LE(entry.filename.length, 28);
    directory.writeUInt32LE((entry.mode << 16) >>> 0, 38);
    directory.writeUInt32LE(localOffset, 42);
    directoryParts.push(directory, entry.filename);
    localOffset += local.length + entry.filename.length + entry.content.length;
  }
  const directoryLength = directoryParts.reduce((total, part) => total + part.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(directoryLength, 12);
  end.writeUInt32LE(localOffset, 16);
  return Buffer.concat([...localParts, ...directoryParts, end]);
}
