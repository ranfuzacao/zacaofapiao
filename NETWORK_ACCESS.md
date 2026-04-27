# 局域网访问指南

## 端口配置

- **后端服务器**: 8765
- **前端客户端**: 8766

## 启动服务

### 1. 启动后端服务器
```bash
cd backend
npm run dev
```

### 2. 启动前端客户端
```bash
cd frontend
npm run dev
```

## 局域网访问

### 获取本机IP地址

**macOS/Linux:**
```bash
ifconfig | grep "inet " | grep -v 127.0.0.1
```

**Windows:**
```bash
ipconfig
```

查找类似 `192.168.x.x` 或 `10.x.x.x` 的IP地址

### 访问地址

假设你的本机IP是 `192.168.1.100`

- **前端界面**: http://192.168.1.100:8766
- **后端API**: http://192.168.1.100:8765

### 分享给局域网内其他用户

1. 确保你的电脑和其他用户在同一个局域网内
2. 确保防火墙允许端口 8765 和 8766 的访问
3. 将前端访问地址 `http://<你的IP>:8766` 分享给其他用户

## 防火墙设置

### macOS
```bash
# 允许端口访问（如果需要）
sudo /usr/libexec/ApplicationFirewall/socketfilterfw --add /usr/local/bin/node
sudo /usr/libexec/ApplicationFirewall/socketfilterfw --unblockapp /usr/local/bin/node
```

### Windows
在 Windows 防火墙中添加入站规则，允许端口 8765 和 8766

## 注意事项

1. 服务器必须保持运行状态，其他用户才能访问
2. 如果更换网络，IP地址可能会变化，需要重新获取并分享新地址
3. 端口 8765 和 8766 是不常用端口，不会与其他开发项目冲突
4. 所有用户共享同一个后端服务，数据是同步的

## 快速启动脚本

可以创建启动脚本方便使用：

**start.sh (macOS/Linux):**
```bash
#!/bin/bash
echo "Starting Invoice Collection System..."
echo "Backend: http://localhost:8765"
echo "Frontend: http://localhost:8766"
echo "Network: http://$(ipconfig getifaddr en0):8766"
echo ""

# 在新终端窗口启动后端
osascript -e 'tell app "Terminal" to do script "cd '$(pwd)'/backend && npm run dev"'

# 等待2秒
sleep 2

# 在新终端窗口启动前端
osascript -e 'tell app "Terminal" to do script "cd '$(pwd)'/frontend && npm run dev"'
```

**start.bat (Windows):**
```batch
@echo off
echo Starting Invoice Collection System...
echo Backend: http://localhost:8765
echo Frontend: http://localhost:8766
echo.

start cmd /k "cd backend && npm run dev"
timeout /t 2
start cmd /k "cd frontend && npm run dev"
```
