import urllib.request
import json
import traceback

API_KEY = "AIzaSyA8V1RZDFlbYGJ16npO3XMbt7K9JOtk5UA"
URL = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={API_KEY}"

data = {
    "contents": [{
        "parts": [{"text": "test"}]
    }],
    "generationConfig": {
        "temperature": 0.4,
        "responseMimeType": "application/json"
    }
}

req = urllib.request.Request(URL, data=json.dumps(data).encode('utf-8'), headers={'Content-Type': 'application/json'})
try:
    with urllib.request.urlopen(req) as response:
        print(response.read().decode('utf-8'))
except urllib.error.HTTPError as e:
    print(f"HTTPError: {e.code}")
    print(e.read().decode('utf-8'))
except Exception as e:
    traceback.print_exc()
