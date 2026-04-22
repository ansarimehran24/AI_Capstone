import urllib.request
import json
import traceback

API_KEY = "AIzaSyA8V1RZDFlbYGJ16npO3XMbt7K9JOtk5UA"
URL = f"https://generativelanguage.googleapis.com/v1beta/models?key={API_KEY}"

req = urllib.request.Request(URL)
try:
    with urllib.request.urlopen(req) as response:
        models = json.loads(response.read().decode('utf-8'))
        for m in models.get('models', []):
            if 'flash' in m['name'] or 'gemini' in m['name']:
                print(m['name'])
except urllib.error.HTTPError as e:
    print(f"HTTPError: {e.code}")
    print(e.read().decode('utf-8'))
except Exception as e:
    traceback.print_exc()
