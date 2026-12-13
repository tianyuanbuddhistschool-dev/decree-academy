#!/bin/bash
# 聖火令 · 三層版本部署腳本
# 用法：
#   ./deploy.sh dev      只部署更新版（日常更新用）
#   ./deploy.sh promote  更新版測試OK → 推正式版 → 正式版推後備版
#   ./deploy.sh all      三版本全部署（首製用）
set -e
cd "$(dirname "$0")"

CF_TOKEN_HINT="wrangler 已登入 tianyuanbuddhistschool@gmail.com"
PB_MAIN="decree-academy"
PB_DEV="decree-academy-dev"
PB_JK="jk-decree-academy"

# 🔴 2026-12-13：npx 嘅 undici 被 npm install 污染壞咗，
#    改用獨立安裝嘅 wrangler（唔會再受 project 內 npm install 影響）
WRANGLER="C:/Users/cheun/Projects/_wrangler/node_modules/.bin/cf-wrangler.cmd"

get_token(){
  printf 'protocol=https\nhost=github.com\nusername=tianyuanbuddhistschool-dev\n\n' | git credential fill 2>/dev/null | grep '^password=' | cut -d= -f2-
}

push_branch(){
  local br="$1"
  local tok=$(get_token)
  git remote set-url origin "https://tianyuanbuddhistschool-dev:${tok}@github.com/tianyuanbuddhistschool-dev/decree-academy.git"
  GIT_TERMINAL_PROMPT=0 GIT_ASKPASS=/bin/true GCM_INTERACTIVE=never git push origin "$br"
}

deploy_pages(){
  local proj="$1"; local br="$2"
  echo "[deploy] $proj ← branch $br"
  if [ -f "$WRANGLER" ]; then
    "$WRANGLER" pages deploy . --project-name="$proj" --branch="$br" --commit-dirty=true 2>&1 | tail -3
  else
    npx wrangler pages deploy . --project-name="$proj" --branch="$br" --commit-dirty=true 2>&1 | tail -3
  fi
}

case "$1" in
  dev)
    git add -A && git commit -m "更新 $(date +%Y-%m-%d\ %H:%M)" || true
    git branch -f dev HEAD
    push_branch dev
    deploy_pages "$PB_DEV" dev
    echo "✅ 更新版已部署：https://$PB_DEV.pages.dev/  （測試OK後執行 ./deploy.sh promote）"
    ;;
  promote)
    echo "[promote] 更新版 → 正式版 → 後備版"
    git branch -f main dev && push_branch main
    deploy_pages "$PB_MAIN" main
    git branch -f jk main && push_branch jk
    deploy_pages "$PB_JK" jk
    echo "✅ 正式版：https://$PB_MAIN.pages.dev/"
    echo "✅ 後備版：https://$PB_JK.pages.dev/"
    ;;
  all)
    git add -A && git commit -m "首製版 $(date +%Y-%m-%d\ %H:%M)" || true
    git branch -f main HEAD && push_branch main
    git branch -f dev HEAD && push_branch dev
    git branch -f jk HEAD && push_branch jk
    deploy_pages "$PB_MAIN" main
    deploy_pages "$PB_DEV" dev
    deploy_pages "$PB_JK" jk
    echo "✅ 三版本全部部署完成"
    ;;
  *)
    echo "用法: ./deploy.sh {dev|promote|all}"
    ;;
esac
