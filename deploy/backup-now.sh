#!/usr/bin/env bash
# SPDX-License-Identifier: GPL-3.0-or-later
# Sao lưu ngay (ngoài lịch hằng ngày): chép một bản cf.db nhất quán vào thư mục backup/.
# Dùng: cd /opt/holo-cafe && ./backup-now.sh
set -euo pipefail
cd "$(dirname "$0")"
docker compose exec -T app node -e "
const { DatabaseSync } = require('node:sqlite');
const f = '/backup/cf-' + new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15) + '-thu-cong.db';
// Mở đúng CSDL của HOLO Cafe; không có thì báo lỗi, không tạo file rỗng
if (!require('node:fs').existsSync('/data/cf.db')) { console.error('Không thấy /data/cf.db'); process.exit(1); }
const db = new DatabaseSync('/data/cf.db');
db.exec(\"PRAGMA busy_timeout = 5000\");
db.exec(\"VACUUM INTO '\" + f + \"'\");
db.close();
console.log('Đã sao lưu: ' + f.replace('/backup/', 'backup/'));
"
