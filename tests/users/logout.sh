#!/bin/bash

. .env.test

curl -Ss -X POST "${URL}"/users/logout \
     -w "\n%{stderr}HTTP Status Code: %{http_code}\nTotal Time: %{time_total}s\n\n" \
     -H "Content-Type: application/json" \
     -b "${COOKIE}" \
     -c "${COOKIE}" \
     -o .tmp_response

jq '.' .tmp_response 2>/dev/null || bat .tmp_response

rm -f .tmp_response
