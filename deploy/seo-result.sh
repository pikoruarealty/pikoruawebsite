#!/usr/bin/env bash
# Prints the result of a weekly run in one word and a few lines, for the owner's message
# (the `tell` job in .github/workflows/seo-agent.yml). This is public: never a figure
# about traffic or enquiries. Tests: node scripts/test-seo-start.mjs
set -euo pipefail
if   [ "${DUE:-success}" = failure ]; then result="FAILED: the check that decides whether a run is due did not work, so nothing was started; the next start time tries again by itself"
elif [ "${DATA_ONLY:-}" = true ]; then
  if [ "$AGENT" = success ]; then result="TEST: the data test passed; nothing was changed"; else result="FAILED: the data test did not pass; nothing was changed"; fi
elif [ "$UNDO" = success ]; then result="UNDONE: publishing or the check of the live website failed, so the change was taken back; the website shows the version before it"
elif [ "$UNDO" = failure ]; then result="URGENT: publishing or the check of the live website failed, and taking the change back failed too; a person must look now"
elif [ "$LIVE" = success ]; then result="LIVE: the changes were checked by a second Claude and published, and the changed pages load"
elif [ -n "$PR" ] && [ "$PUBLISH" = failure ]; then result="WAITING: approved, but it could not be published by itself; a person can merge the pull request"
elif [ -n "$PR" ]; then result="WAITING: the pull request needs a person's yes; the question is under \"Independent review\""
elif [ "$AGENT" = success ] && [ "$PROPOSED" != true ]; then result="NO CHANGE: the run finished and nothing needed a change"
elif [ "$AGENT" = success ] && [ "$REVIEW" = success ] && [ "$REVIEWED" != true ]; then result="NO CHANGE: the second Claude did not let the proposed change through"
else result="FAILED: the run stopped before the end, and the website was not changed"
fi
echo "$result"
echo
echo "Finished: $(TZ=Asia/Kolkata date '+%A %d %B %Y, %H:%M IST')"
echo "Started by: $EVENT"
[ -z "$PR" ] || echo "Pull request: $REPO_URL/pull/$PR"
echo "Run: $REPO_URL/actions/runs/$RUN_ID"
echo "Steps: improve=$AGENT, second Claude=$REVIEW, checks=$VERIFY, pull request=$PROPOSE, merge=$PUBLISH, live check=$LIVE, undo=$UNDO"
