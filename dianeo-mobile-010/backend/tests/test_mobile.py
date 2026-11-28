import os, unittest
from unittest.mock import patch, AsyncMock
from fastapi.testclient import TestClient
from mobile_api import app
class MobileTest(unittest.TestCase):
 def setUp(self):
  os.environ['DIANEO_PAIRING']='a'*32;self.client=TestClient(app);self.headers={'Authorization':'Bearer '+'a'*32}
 def test_no_token(self):self.assertEqual(self.client.get('/health').status_code,401)
 def test_health(self):self.assertEqual(self.client.get('/health',headers=self.headers).json()['version'],'0.1.0')
 def test_invalid_barcode(self):self.assertEqual(self.client.post('/off',headers=self.headers,json={'value':'abc'}).status_code,400)
 def test_mock_off(self):
  with patch('mobile_api.get_off',new=AsyncMock(return_value={'name':'Test','source':'Open Food Facts'})):
   self.assertEqual(self.client.post('/off',headers=self.headers,json={'value':'3017620422003'}).json()['name'],'Test')
 def test_advice_invalid(self):self.assertEqual(self.client.post('/advice',headers=self.headers,json={'mode':'bad','summary':'','constraints':'','days':3}).status_code,400)
