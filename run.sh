#!/bin/bash

echo "Starting Flask..."
python3 app.py &
FLASK_PID=$!

sleep 3

echo "Starting ngrok..."
./ngrok http 5000 > ngrok.log 2>&1 &
NGROK_PID=$!

echo "Waiting for ngrok URL..."
sleep 7

# استخراج الرابط بقراءه ملف اللوج
URL=$(grep -oE "https://[a-zA-Z0-9.-]+\.ngrok\.io" ngrok.log | head -n 1)

echo "-------------------------------------"
echo "Your public ngrok URL: $URL"
echo "-------------------------------------"

echo "Flask PID=$FLASK_PID, ngrok PID=$NGROK_PID"
echo "Press Ctrl+C to stop both."

wait $FLASK_PID
