set -e; cd /home/claude/retirement-calculator
for d in gap rework; do mkdir -p $d; for f in index.html app.css app.js people.js compass-worker.js; do cp /home/user/ux/build/$d/$f $d/; done; done
git add -A; git commit -qm "${1:-UX mockups (test pages, made-up plans, never merge)}

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"; git push -q origin ux-mockups-preview 2>&1 | tail -2; git rev-parse HEAD
