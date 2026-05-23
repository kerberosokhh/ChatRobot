# 关闭 Cursor 后运行此脚本，删除旧目录 AICodingTest1
# 新项目位于: e:\github\ChatRobot

$old = "e:\github\AICodingTest1"
$new = "e:\github\ChatRobot"

if (-not (Test-Path $new)) {
    Write-Error "ChatRobot 目录不存在，请先确认复制已完成。"
    exit 1
}

if (Test-Path $old) {
    Remove-Item -Path $old -Recurse -Force
    Write-Host "已删除旧目录: $old"
} else {
    Write-Host "旧目录已不存在: $old"
}

Write-Host "请用 Cursor 打开: $new"
