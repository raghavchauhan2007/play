#!/bin/bash

URL="http://localhost:8000/api/v1"
ENDPOINT="/users/register"

METHOD="POST"

DATA='{ "username": "raghav",
  "email": "raghavchauhan@rc.com",
  "fullname": "Raghav Chauhan",
  "password": "raghav12345"
}'

curl -Ss -X "${METHOD}" "${URL}""${ENDPOINT}" \
     -H "Content-Type: application/json" \
     -d "${DATA}" \
     -w "\n%{stderr}HTTP Status Code: %{http_code}\nTotal Time: %{time_total}s\n\n" \
     # | jq '.'



# HTTP Version: %{http_version}
# Bytes Downloaded: %{size_download}
# Bytes Uploaded: %{size_upload}
# Remote IP & PORT: %{remote_ip}:%{remote_port}
# DNS Lookup Time: %{time_namelookup}s
# TCP Connection Time: %{time_connect}s
# TLS Handshake Time: %{time_appconnect}s
# Time to First Byte: %{time_starttransfer}s
