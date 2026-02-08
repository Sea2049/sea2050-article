#!/bin/bash
# PIP 数据库备份脚本
# 添加到 crontab: 0 19 * * * /path/to/backup-db.sh (UTC 19:00 = UTC+8 03:00)

set -euo pipefail

BACKUP_DIR="/tmp/pip-backups"
DB_CONTAINER="pip-postgres-prod"
DB_NAME="pip_prod"
DB_USER="pip"
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="${BACKUP_DIR}/pip_${DATE}.sql.gz"
KEEP_DAYS=7

# OSS 配置
OSS_BUCKET="your-oss-bucket"
OSS_PATH="pip-backups/"

# 创建备份目录
mkdir -p ${BACKUP_DIR}

echo "[$(date)] 开始备份..."

# 执行 pg_dump
docker exec ${DB_CONTAINER} pg_dump -U ${DB_USER} ${DB_NAME} | gzip > ${BACKUP_FILE}

echo "[$(date)] 备份完成: ${BACKUP_FILE} ($(du -h ${BACKUP_FILE} | cut -f1))"

# 上传到阿里云 OSS（需要安装 ossutil）
if command -v ossutil &> /dev/null; then
  ossutil cp ${BACKUP_FILE} oss://${OSS_BUCKET}/${OSS_PATH}
  echo "[$(date)] 已上传到 OSS"
fi

# 清理本地旧备份
find ${BACKUP_DIR} -name "pip_*.sql.gz" -mtime +${KEEP_DAYS} -delete
echo "[$(date)] 已清理 ${KEEP_DAYS} 天前的备份"

# 清理 OSS 旧备份
if command -v ossutil &> /dev/null; then
  ossutil rm oss://${OSS_BUCKET}/${OSS_PATH} --include "pip_*.sql.gz" --older-than ${KEEP_DAYS}d -r -f 2>/dev/null || true
fi

echo "[$(date)] 备份流程完成"
