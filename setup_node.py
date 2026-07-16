import os
import urllib.request
import zipfile
import sys

node_dir = r"C:\Users\Samruddhi Thakare\.gemini\antigravity\scratch\node"
os.makedirs(node_dir, exist_ok=True)
zip_path = os.path.join(node_dir, "node.zip")
url = "https://nodejs.org/dist/v22.12.0/node-v22.12.0-win-x64.zip"

try:
    print("Downloading Node.js v22.12.0 from official servers...")
    urllib.request.urlretrieve(url, zip_path)
    print("Download complete. Extracting files...")
    
    with zipfile.ZipFile(zip_path, 'r') as zip_ref:
        zip_ref.extractall(node_dir)
        
    print("Extraction complete. Cleaning up zip archive...")
    os.remove(zip_path)
    
    # Verify the installation path
    executable_path = os.path.join(node_dir, "node-v22.12.0-win-x64", "node.exe")
    if os.path.exists(executable_path):
        print(f"Node.js is ready at: {executable_path}")
    else:
        print("Warning: node.exe could not be found in the expected path.", file=sys.stderr)
        
except Exception as e:
    print(f"Error setting up Node.js: {e}", file=sys.stderr)
    sys.exit(1)
