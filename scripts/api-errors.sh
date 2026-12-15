#!/usr/bin/env bash
#
# Demonstrates every API error case (400, 404, 409) plus the happy paths,
# against a running instance (default http://localhost:3000, mock AI mode).
#
# Usage: scripts/api-errors.sh [baseUrl]

set -u

BASE="${1:-http://localhost:3000}"
TMP="$(mktemp)"
FAILURES=0

check() {
  desc="$1"; expected="$2"; actual="$3"
  if [ "$expected" = "$actual" ]; then
    printf 'PASS  %-52s (%s)\n' "$desc" "$actual"
  else
    printf 'FAIL  %-52s expected %s got %s\n' "$desc" "$expected" "$actual"
    printf '      body: %s\n' "$(head -c 220 "$TMP")"
    FAILURES=$((FAILURES + 1))
  fi
}

req() {
  method="$1"; path="$2"; data="${3:-}"
  if [ -n "$data" ]; then
    curl -s -o "$TMP" -w '%{http_code}' -X "$method" "$BASE$path" \
      -H 'Content-Type: application/json' -d "$data"
  else
    curl -s -o "$TMP" -w '%{http_code}' -X "$method" "$BASE$path"
  fi
}

json_value() {
  python3 -c "import json,sys; print(json.load(open('$TMP'))$1)" 2>/dev/null
}

LONG_BODY="This spec body is long enough to satisfy the fifty character minimum."
VALID_SPEC="{\"title\":\"AI Meeting Notes\",\"problem\":\"Teams forget decisions made in meetings\",\"targetUser\":\"Product managers and team leads\",\"goals\":\"Capture decisions\",\"body\":\"$LONG_BODY\"}"

echo "== Spec CRUD =="
CODE=$(req POST /api/specs "$VALID_SPEC"); check "create valid spec" 201 "$CODE"
SPEC_ID=$(json_value "['spec']['id']")

CODE=$(req POST /api/specs "{\"body\":\"$LONG_BODY\"}"); check "create spec without title (400)" 400 "$CODE"
CODE=$(req POST /api/specs '{"title":"X","body":"Too short."}'); check "create spec with body < 50 chars (400)" 400 "$CODE"
CODE=$(req POST /api/specs "{\"title\":\"X\",\"problem\":\"A valid problem statement\",\"targetUser\":\"PMs\",\"body\":\"$LONG_BODY\"}"); check "create spec with targetUser < 10 chars (400)" 400 "$CODE"
CODE=$(req GET /api/specs/doesnotexist); check "get unknown spec (404)" 404 "$CODE"
CODE=$(req PATCH /api/specs/doesnotexist '{"title":"X"}'); check "patch unknown spec (404)" 404 "$CODE"
CODE=$(req DELETE /api/specs/doesnotexist); check "delete unknown spec (404)" 404 "$CODE"
CODE=$(req PATCH "/api/specs/$SPEC_ID" '{}'); check "patch spec with no fields (400)" 400 "$CODE"

echo "== Review rounds (mock AI) =="
CODE=$(req POST "/api/specs/$SPEC_ID/rounds" '{"personaKeys":[]}'); check "start round with no personas (400)" 400 "$CODE"
CODE=$(req POST "/api/specs/$SPEC_ID/rounds" '{"personaKeys":["exec","wizard"]}'); check "start round with unknown persona (400)" 400 "$CODE"
CODE=$(req POST "/api/specs/$SPEC_ID/rounds" '{"personaKeys":["exec","legal"]}'); check "start round with two personas (201)" 201 "$CODE"
ROUND_ID=$(json_value "['round']['id']")
QUESTION_IDS=$(python3 -c "import json; [print(q['id']) for q in json.load(open('$TMP'))['round']['questions']]")
CODE=$(req GET "/api/rounds/$ROUND_ID"); check "get round (200)" 200 "$CODE"
CODE=$(req GET /api/rounds/doesnotexist); check "get unknown round (404)" 404 "$CODE"

echo "== Resolve =="
FIRST_Q=$(echo "$QUESTION_IDS" | head -1)
SECOND_Q=$(echo "$QUESTION_IDS" | sed -n 2p)
CODE=$(req POST "/api/questions/$FIRST_Q/answers" '{"text":"   "}'); check "empty answer (400)" 400 "$CODE"
CODE=$(req POST "/api/questions/$FIRST_Q/answers" '{"text":"We lose deals to manual note-taking."}'); check "answer question (201)" 201 "$CODE"
CODE=$(req POST "/api/questions/doesnotexist/answers" '{"text":"hi"}'); check "answer unknown question (404)" 404 "$CODE"
CODE=$(req PATCH "/api/questions/$FIRST_Q" '{"status":"Deferred"}'); check "defer already-answered question (409)" 409 "$CODE"
CODE=$(req PATCH "/api/questions/$SECOND_Q" '{"status":"Deferred"}'); check "defer open question (200)" 200 "$CODE"
CODE=$(req PATCH "/api/questions/$SECOND_Q" '{"status":"Open"}'); check "reopen deferred question (200)" 200 "$CODE"

echo "== Verdict =="
CODE=$(req POST "/api/specs/$SPEC_ID/verdict" '{"verdict":"Build"}'); check "build while blockers open (409)" 409 "$CODE"
CODE=$(req POST "/api/specs/$SPEC_ID/verdict" '{"verdict":"Dont_Build"}'); check "dont_build without reason (400)" 400 "$CODE"

for QID in $QUESTION_IDS; do
  req POST "/api/questions/$QID/answers" '{"text":"Resolved in sparring."}' > /dev/null
done
CODE=$(req POST "/api/specs/$SPEC_ID/verdict" '{"verdict":"Build"}'); check "build after all blockers answered (200)" 200 "$CODE"
CODE=$(req GET "/api/specs/$SPEC_ID"); VERDICT=$(json_value "['spec']['verdict']")
check "verdict is BUILD after edit target" 200 "$CODE"
check "spec verdict reads BUILD" BUILD "$VERDICT"

CODE=$(req PATCH "/api/specs/$SPEC_ID" '{"title":"AI Meeting Notes v2"}'); check "edit spec after verdict (200)" 200 "$CODE"
VERDICT=$(json_value "['spec']['verdict']")
check "editing spec resets verdict to PENDING" PENDING "$VERDICT"

CODE=$(req POST "/api/specs/$SPEC_ID/verdict" '{"verdict":"Dont_Build","reason":"Exec sparring killed it: no evidence of willingness to pay."}'); check "dont_build with reason (200)" 200 "$CODE"
VERDICT=$(json_value "['spec']['verdict']")
check "spec verdict reads DONT_BUILD" DONT_BUILD "$VERDICT"

echo "== New round on decided spec =="
CODE=$(req POST "/api/specs/$SPEC_ID/rounds" '{"personaKeys":["exec"]}'); check "start new round on decided spec (201)" 201 "$CODE"
CODE=$(req GET "/api/specs/$SPEC_ID"); VERDICT=$(json_value "['spec']['verdict']")
REASON_CLEARED=$(json_value "['spec']['verdictReason'] is None")
check "new round resets verdict to PENDING" PENDING "$VERDICT"
check "new round clears verdict reason" True "$REASON_CLEARED"

echo "== Cleanup =="
CODE=$(req DELETE "/api/specs/$SPEC_ID"); check "delete spec (200, cascades)" 200 "$CODE"
CODE=$(req GET "/api/specs/$SPEC_ID"); check "deleted spec is gone (404)" 404 "$CODE"

rm -f "$TMP"
if [ "$FAILURES" -gt 0 ]; then
  echo "$FAILURES check(s) FAILED"
  exit 1
fi
echo "All checks passed."
