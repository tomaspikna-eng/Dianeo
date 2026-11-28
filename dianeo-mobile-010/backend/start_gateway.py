import os,secrets,socket
from pathlib import Path
from dotenv import load_dotenv
base=Path(__file__).parent
load_dotenv(base/'.env')
pair=base/'.pairing'
if not pair.exists():pair.write_text(secrets.token_urlsafe(32),encoding='utf-8')
os.environ['DIANEO_PAIRING']=pair.read_text().strip()
print('Párovací kód: '+os.environ['DIANEO_PAIRING'])
print('Adresy notebooku: '+', '.join(socket.gethostbyname_ex(socket.gethostname())[2]))
print('Použi iba dôveryhodnú súkromnú Wi-Fi, port 8765. Neotváraj port na internete.')
import uvicorn
uvicorn.run('mobile_api:app',host='0.0.0.0',port=8765,access_log=False)
