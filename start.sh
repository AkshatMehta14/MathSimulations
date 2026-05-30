#!/bin/bash
# Run a local server so ES modules load correctly in the browser.
cd "$(dirname "$0")"

find_free_port() {
  local port=$1
  while [ "$port" -lt 8800 ]; do
    if ! lsof -iTCP:"$port" -sTCP:LISTEN -t >/dev/null 2>&1; then
      echo "$port"
      return 0
    fi
    port=$((port + 1))
  done
  echo ""
  return 1
}

PORT=$(find_free_port 8765)
if [ -z "$PORT" ]; then
  echo "No free port found between 8765–8799."
  echo "Stop the old server:  kill \$(lsof -t -iTCP:8765 -sTCP:LISTEN)"
  exit 1
fi

if [ "$PORT" != "8765" ]; then
  echo "Port 8765 is busy — using $PORT instead."
fi

echo "Open http://localhost:$PORT in your browser"
echo "Press Ctrl+C to stop"
python3 -m http.server "$PORT"
