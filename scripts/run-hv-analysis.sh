#!/bin/bash
# GitHub AI Monitor - 执行 hv-analysis 研究任务
# 供 hermes cron 调用

SCRIPT_DIR="/Users/cuizhaoming1/Documents/trae_projects/agentte/baoanxiaoxiongai/scripts"
TASKS_FILE="$SCRIPT_DIR/../data/hv_tasks.json"
OUTPUT_DIR="$SCRIPT_DIR/../data/hv_reports"

mkdir -p "$OUTPUT_DIR"

if [ ! -f "$TASKS_FILE" ]; then
    echo "⚠️  没有待处理的研究任务"
    exit 0
fi

# 检查任务数量
TASK_COUNT=$(cat "$TASKS_FILE" | jq length 2>/dev/null || echo "0")

if [ "$TASK_COUNT" = "0" ] || [ "$TASK_COUNT" = "" ]; then
    echo "⚠️  没有待处理的研究任务"
    exit 0
fi

echo "📋 发现 $TASK_COUNT 个待分析任务"

# 读取第一个任务
TASK=$(cat "$TASKS_FILE" | jq '.[0]')

REPO_NAME=$(echo "$TASK" | jq -r '.repo_name')
REPO_URL=$(echo "$TASK" | jq -r '.url')
HV_PROMPT=$(echo "$TASK" | jq -r '.hv_prompt')

echo ""
echo "🧠 开始分析: $REPO_NAME"
echo "   $REPO_URL"
echo ""

# 生成 Claude Code 命令
# 注意：这需要 Claude Code CLI 在 PATH 中
CLAUDE_CMD="claude"

if command -v "$CLAUDE_CMD" &> /dev/null; then
    echo "📝 使用 Claude Code 执行横纵分析..."

    # 创建临时 prompt 文件
    PROMPT_FILE="$OUTPUT_DIR/prompt_$(date +%s).txt"
    echo "$HV_PROMPT" > "$PROMPT_FILE"

    # 执行分析（后台运行，避免阻塞）
    nohup $CLAUDE_CMD -p "$(cat "$PROMPT_FILE")" > "$OUTPUT_DIR/result_$(date +%s).txt" 2>&1 &
    HV_PID=$!

    echo "✅ 分析任务已提交 (PID: $HV_PID)"
    echo "📁 输出目录: $OUTPUT_DIR"
    echo "   使用以下命令查看进度:"
    echo "   tail -f $OUTPUT_DIR/result_*.txt"
else
    echo "⚠️  Claude Code CLI 未安装"
    echo ""
    echo "📝 请手动执行以下命令进行深度分析:"
    echo ""
    echo "   claude -p '$HV_PROMPT'"
    echo ""
    echo "💡 或者在 Claude Code 中输入:"
    echo "   /hv-analysis"
    echo ""
    echo "   然后粘贴以下内容:"
    echo "   $HV_PROMPT"
fi
