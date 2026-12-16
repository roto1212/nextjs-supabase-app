#!/bin/sh
# PostToolUse(Edit|Write|MultiEdit): Claude가 수정한 파일에 Prettier 적용
# stdin의 JSON에서 file_path를 꺼낸다 (jq 없이 node 사용)
file=$(node -e 'let s="";process.stdin.on("data",c=>s+=c).on("end",()=>{try{console.log(JSON.parse(s).tool_input.file_path||"")}catch{}})')
[ -z "$file" ] && exit 0
case "$file" in
    *.ts|*.tsx|*.js|*.jsx|*.mjs|*.mts|*.json|*.css|*.md)
        cd "$CLAUDE_PROJECT_DIR" 2>/dev/null || exit 0
        npx --no-install prettier --write --ignore-unknown "$file" >/dev/null 2>&1
        ;;
esac
exit 0
