# PIP 部署清单（Alpha）

## 1. 阿里云 ECS 配置

- [ ] 创建 ECS 实例（2C4G，Ubuntu 22.04）
- [ ] 安装 Docker + Docker Compose
- [ ] 安装 Nginx（或使用 Docker 中的 Nginx）
- [ ] 配置安全组：开放 80、443 端口

## 2. Cloudflare 配置

- [ ] 添加域名到 Cloudflare
- [ ] DNS A 记录指向 ECS IP
- [ ] SSL/TLS 设置为 Full (Strict)（F13：必须使用 HTTPS，否则 secure cookie 不工作）
- [ ] 生成 Origin Certificate 安装到服务器
- [ ] 缓存规则：`/_next/static/*` 缓存；API 路由不缓存
- [ ] 客户端通过 HTTPS 访问，Cookie 才会正确发送

## 3. 邮件 SPF 配置

- [ ] 按 Resend/SendGrid 文档添加 SPF TXT 记录
- [ ] 验证发送域名

## 4. 部署步骤

```bash
# 1. 克隆代码
git clone <repo-url> /opt/pip
cd /opt/pip

# 2. 配置环境变量
cp .env.example .env.production
# 编辑 .env.production 填入所有配置

# 3. 首次部署
docker-compose -f docker-compose.prod.yml up -d postgres
sleep 10
docker-compose -f docker-compose.prod.yml run --rm next-app npx prisma migrate deploy
docker-compose -f docker-compose.prod.yml up -d

# 4. 验证
curl http://localhost/api/health
```

## 5. 数据库备份

```bash
chmod +x scripts/backup-db.sh
# 添加到 crontab
crontab -e
# 添加: 0 19 * * * /opt/pip/scripts/backup-db.sh >> /var/log/pip/backup.log 2>&1
```

## 6. 监控

- [ ] 注册 UptimeRobot（免费）
- [ ] 添加 HTTP 监控：`https://yourdomain.com/api/health`
- [ ] 设置 5 分钟检查间隔
- [ ] 配置宕机通知邮箱/短信

## 7. 日志

```bash
# 查看应用日志
docker logs pip-next-app-prod -f

# 查看 PostgreSQL 日志
docker logs pip-postgres-prod -f
```
