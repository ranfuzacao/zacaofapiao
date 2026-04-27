#!/bin/bash

# 测试环境设置脚本
# 用于初始化和重置测试环境

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
INVOICES_DIR="$SCRIPT_DIR/invoices"

echo "=== 发票收集系统 - 测试环境设置 ==="
echo ""

# 函数：清理测试环境
cleanup_test_env() {
    echo "清理现有测试环境..."
    
    # 删除归集人目录
    if [ -d "$INVOICES_DIR/张三" ]; then
        rm -rf "$INVOICES_DIR/张三"
        echo "  ✓ 删除 张三 目录"
    fi
    
    if [ -d "$INVOICES_DIR/李四" ]; then
        rm -rf "$INVOICES_DIR/李四"
        echo "  ✓ 删除 李四 目录"
    fi
    
    if [ -d "$INVOICES_DIR/王五" ]; then
        rm -rf "$INVOICES_DIR/王五"
        echo "  ✓ 删除 王五 目录"
    fi
    
    # 删除所有PDF文件
    if ls "$INVOICES_DIR"/*.pdf 1> /dev/null 2>&1; then
        rm -f "$INVOICES_DIR"/*.pdf
        echo "  ✓ 删除现有PDF文件"
    fi
    
    echo ""
}

# 函数：生成测试PDF文件
generate_pdfs() {
    echo "生成测试PDF文件..."
    cd "$SCRIPT_DIR/.."
    node test-data/generate-test-pdfs.js
    echo ""
}

# 函数：显示测试环境状态
show_status() {
    echo "=== 测试环境状态 ==="
    echo ""
    echo "发票目录: $INVOICES_DIR"
    echo ""
    
    if [ -d "$INVOICES_DIR" ]; then
        echo "PDF文件:"
        ls -lh "$INVOICES_DIR"/*.pdf 2>/dev/null || echo "  (无PDF文件)"
        echo ""
        
        echo "归集人目录:"
        for collector in "张三" "李四" "王五"; do
            if [ -d "$INVOICES_DIR/$collector" ]; then
                echo "  ✓ $collector (存在)"
            else
                echo "  ✗ $collector (不存在)"
            fi
        done
    else
        echo "  ✗ 发票目录不存在"
    fi
    echo ""
}

# 主逻辑
case "${1:-setup}" in
    setup)
        echo "模式: 完整设置"
        echo ""
        cleanup_test_env
        generate_pdfs
        show_status
        echo "✓ 测试环境设置完成！"
        ;;
    
    clean)
        echo "模式: 仅清理"
        echo ""
        cleanup_test_env
        echo "✓ 测试环境清理完成！"
        ;;
    
    generate)
        echo "模式: 仅生成PDF"
        echo ""
        generate_pdfs
        echo "✓ PDF文件生成完成！"
        ;;
    
    status)
        show_status
        ;;
    
    *)
        echo "用法: $0 [setup|clean|generate|status]"
        echo ""
        echo "命令:"
        echo "  setup    - 清理并重新生成测试环境（默认）"
        echo "  clean    - 仅清理测试环境"
        echo "  generate - 仅生成PDF文件"
        echo "  status   - 显示测试环境状态"
        exit 1
        ;;
esac
