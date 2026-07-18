#!/bin/bash

. .env.test

DATA='{
  "email": "raghav@gmail.com",
  "password": "shreenaa"
}'

curl -Ss -X POST "${URL}"/users/login \
     -w "\n%{stderr}HTTP Status Code: %{http_code}\nTotal Time: %{time_total}s\n\n" \
     -H "Content-Type: application/json" \
     -c "${COOKIE}" \
     -d "${DATA}" \
     -o .tmp_response

jq '.' .tmp_response 2>/dev/null || bat .tmp_response

rm -f .tmp_response
