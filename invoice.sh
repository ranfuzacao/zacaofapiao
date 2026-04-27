#!/bin/bash

# 发票收集系统启动脚本
# 用法: ./invoice.sh {start|stop|restart|status}

# 配置
DEFAULT_BACKEND_PORT=8765
FRONTEND_PORT=8766
BACKEND_DIR="backend"
FRONTEND_DIR="frontend"
PID_DIR=".pids"
BACKEND_PID_FILE="$PID_DIR/backend.pid"
FRONTEND_PID_FILE="$PID_DIR/frontend.pid"
LOG_DIR="logs"
BACKEND_LOG="$LOG_DIR/backend.log"
FRONTEND_LOG="$LOG_DIR/frontend.log"
BACKEND_CONFIG_FILE="$BACKEND_DIR/config/config.json"

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 创建必要的目录
mkdir -p "$PID_DIR"
mkdir -p "$LOG_DIR"

# 获取本机IP地址
get_local_ip() {
    # 尝试多种方法获取IP
    local ip=$(ipconfig getifaddr en0 2>/dev/null)
    if [ -z "$ip" ]; then
        ip=$(ipconfig getifaddr en1 2>/dev/null)
    fi
    if [ -z "$ip" ]; then
        ip=$(ifconfig | grep "inet " | grep -v 127.0.0.1 | awk '{print $2}' | head -n 1)
    fi
    echo "$ip"
}

# 读取后端端口配置
get_backend_port() {
    if [ -f "$BACKEND_CONFIG_FILE" ]; then
        local configured_port
        configured_port=$(node -e '
const fs = require("fs");
const filePath = process.argv[1];
try {
  const config = JSON.parse(fs.readFileSync(filePath, "utf8"));
  const port = Number(config.port);
  if (Number.isInteger(port) && port >= 1000 && port <= 65535) {
    process.stdout.write(String(port));
  }
} catch (_error) {}
' "$BACKEND_CONFIG_FILE")

        if [ -n "$configured_port" ]; then
            echo "$configured_port"
            return
        fi
    fi

    echo "$DEFAULT_BACKEND_PORT"
}

# 检查进程是否运行
is_running() {
    local pid_file=$1
    if [ -f "$pid_file" ]; then
        local pid=$(cat "$pid_file")
        if ps -p "$pid" > /dev/null 2>&1; then
            return 0
        else
            rm -f "$pid_file"
            return 1
        fi
    fi
    return 1
}

# 启动后端
start_backend() {
    if is_running "$BACKEND_PID_FILE"; then
        echo -e "${YELLOW}后端服务已在运行中${NC}"
        return 0
    fi
    
    echo -e "${BLUE}启动后端服务...${NC}"
    cd "$BACKEND_DIR"
    
    # 后台启动后端
    nohup npm run dev > "../$BACKEND_LOG" 2>&1 &
    local pid=$!
    echo $pid > "../$BACKEND_PID_FILE"
    
    cd ..
    
    # 等待服务启动
    sleep 3
    
    if is_running "$BACKEND_PID_FILE"; then
        echo -e "${GREEN}✓ 后端服务启动成功 (PID: $pid)${NC}"
        return 0
    else
        echo -e "${RED}✗ 后端服务启动失败${NC}"
        return 1
    fi
}

# 启动前端
start_frontend() {
    if is_running "$FRONTEND_PID_FILE"; then
        echo -e "${YELLOW}前端服务已在运行中${NC}"
        return 0
    fi
    
    echo -e "${BLUE}启动前端服务...${NC}"
    cd "$FRONTEND_DIR"
    
    # 后台启动前端
    nohup npm run dev > "../$FRONTEND_LOG" 2>&1 &
    local pid=$!
    echo $pid > "../$FRONTEND_PID_FILE"
    
    cd ..
    
    # 等待服务启动
    sleep 3
    
    if is_running "$FRONTEND_PID_FILE"; then
        echo -e "${GREEN}✓ 前端服务启动成功 (PID: $pid)${NC}"
        return 0
    else
        echo -e "${RED}✗ 前端服务启动失败${NC}"
        return 1
    fi
}

# 停止服务
stop_service() {
    local name=$1
    local pid_file=$2
    
    if is_running "$pid_file"; then
        local pid=$(cat "$pid_file")
        echo -e "${BLUE}停止${name}服务 (PID: $pid)...${NC}"
        
        # 尝试优雅关闭
        kill "$pid" 2>/dev/null
        
        # 等待最多5秒
        local count=0
        while [ $count -lt 5 ] && ps -p "$pid" > /dev/null 2>&1; do
            sleep 1
            count=$((count + 1))
        done
        
        # 如果还在运行，强制关闭
        if ps -p "$pid" > /dev/null 2>&1; then
            echo -e "${YELLOW}强制停止${name}服务...${NC}"
            kill -9 "$pid" 2>/dev/null
        fi
        
        rm -f "$pid_file"
        echo -e "${GREEN}✓ ${name}服务已停止${NC}"
    else
        echo -e "${YELLOW}${name}服务未运行${NC}"
    fi
}

# 显示服务状态
show_status() {
    local ip=$(get_local_ip)
    local backend_port=$(get_backend_port)
    
    echo -e "\n${BLUE}=== 发票收集系统状态 ===${NC}\n"
    
    # 后端状态
    if is_running "$BACKEND_PID_FILE"; then
        local backend_pid=$(cat "$BACKEND_PID_FILE")
        echo -e "${GREEN}后端服务: 运行中${NC} (PID: $backend_pid)"
        echo -e "  本地访问: ${BLUE}http://localhost:$backend_port${NC}"
        if [ -n "$ip" ]; then
            echo -e "  局域网访问: ${BLUE}http://$ip:$backend_port${NC}"
        fi
    else
        echo -e "${RED}后端服务: 未运行${NC}"
    fi
    
    echo ""
    
    # 前端状态
    if is_running "$FRONTEND_PID_FILE"; then
        local frontend_pid=$(cat "$FRONTEND_PID_FILE")
        echo -e "${GREEN}前端服务: 运行中${NC} (PID: $frontend_pid)"
        echo -e "  本地访问: ${BLUE}http://localhost:$FRONTEND_PORT${NC}"
        if [ -n "$ip" ]; then
            echo -e "  局域网访问: ${BLUE}http://$ip:$FRONTEND_PORT${NC}"
        fi
    else
        echo -e "${RED}前端服务: 未运行${NC}"
    fi
    
    echo ""
}

# 启动所有服务
start_all() {
    echo -e "\n${GREEN}=== 启动发票收集系统 ===${NC}\n"
    
    start_backend
    local backend_status=$?
    
    start_frontend
    local frontend_status=$?
    
    if [ $backend_status -eq 0 ] && [ $frontend_status -eq 0 ]; then
        echo ""
        show_status
        echo -e "${GREEN}系统启动完成！${NC}\n"
        echo -e "日志文件:"
        echo -e "  后端: ${BACKEND_LOG}"
        echo -e "  前端: ${FRONTEND_LOG}"
        echo ""
    else
        echo -e "\n${RED}系统启动失败，请查看日志文件${NC}\n"
        return 1
    fi
}

# 停止所有服务
stop_all() {
    echo -e "\n${GREEN}=== 停止发票收集系统 ===${NC}\n"
    
    stop_service "前端" "$FRONTEND_PID_FILE"
    stop_service "后端" "$BACKEND_PID_FILE"
    
    echo -e "\n${GREEN}系统已停止${NC}\n"
}

# 重启所有服务
restart_all() {
    echo -e "\n${GREEN}=== 重启发票收集系统 ===${NC}\n"
    
    stop_all
    sleep 2
    start_all
}

# 主函数
main() {
    case "$1" in
        start)
            start_all
            ;;
        stop)
            stop_all
            ;;
        restart)
            restart_all
            ;;
        status)
            show_status
            ;;
        *)
            echo "用法: $0 {start|stop|restart|status}"
            echo ""
            echo "命令说明:"
            echo "  start   - 启动后端和前端服务"
            echo "  stop    - 停止后端和前端服务"
            echo "  restart - 重启后端和前端服务"
            echo "  status  - 查看服务运行状态"
            echo ""
            exit 1
            ;;
    esac
}

# 执行主函数
main "$@"
