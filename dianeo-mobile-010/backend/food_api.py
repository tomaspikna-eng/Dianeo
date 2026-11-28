"""Read-only provider adapters. No persistent food cache or secret exposure."""
import asyncio, math, os, re, time
import httpx

NUTRIENTS = {'kcal':'calories','carbs_g':'carbohydrate','sugars_g':'sugar','protein_g':'protein','fat_g':'fat','fiber_g':'fiber'}
OFF_KEYS = {'kcal':'energy-kcal_100g','carbs_g':'carbohydrates_100g','sugars_g':'sugars_100g','protein_g':'proteins_100g','fat_g':'fat_100g','fiber_g':'fiber_100g'}
TOKEN_URL='https://oauth.fatsecret.com/connect/token'
FSP_URL='https://platform.fatsecret.com/rest/'
OFF_URL='https://world.openfoodfacts.org/api/v2/product/'
_token=None
_expiry=0
_token_lock=asyncio.Lock()
class FoodError(Exception): pass

def reset_token():
 global _token,_expiry
 _token=None;_expiry=0

def num(v):
 try:
  if isinstance(v,bool): return None
  x=float(v)
  return x if math.isfinite(x) and x>=0 else None
 except (TypeError,ValueError): return None

def objects(v): return [v] if isinstance(v,dict) else [x for x in v if isinstance(x,dict)] if isinstance(v,list) else []

def image_url(v):
 return v if isinstance(v,str) and re.match(r'^https://(?:images\.openfoodfacts\.org|static\.fatsecret\.com|m\.ftscrt\.com|images\.fatsecret\.com)/',v) else None

def response_json(r,provider):
 if r.status_code==429: raise FoodError(provider+': prekročený limit API. Skús neskôr.')
 if r.status_code in (401,403): raise FoodError(provider+': prístup odmietnutý. Over kľúče, rozsah plánu a pri FSP povolenú verejnú IP adresu.')
 if r.status_code>=400: raise FoodError(provider+': HTTP '+str(r.status_code))
 try: j=r.json()
 except ValueError: raise FoodError(provider+': neplatná JSON odpoveď.')
 if not isinstance(j,dict): raise FoodError(provider+': neplatná odpoveď.')
 if j.get('error'):
  err=j['error']; code=err.get('code','?') if isinstance(err,dict) else '?'
  raise FoodError(provider+': API chyba '+str(code)[:20]+'. Over oprávnenia a IP adresu.')
 return j

async def token(c):
 global _token,_expiry
 async with _token_lock:
  if _token and time.monotonic()<_expiry:return _token
  ident=os.getenv('FATSECRET_CLIENT_ID',''); secret=os.getenv('FATSECRET_CLIENT_SECRET','')
  if not ident or not secret:raise FoodError('Najprv nastav FatSecret Client ID a Client Secret.')
  r=await c.post(TOKEN_URL,auth=(ident,secret),data={'grant_type':'client_credentials','scope':'basic'})
  j=response_json(r,'FatSecret OAuth')
  t=j.get('access_token'); expiry=num(j.get('expires_in'))
  if not isinstance(t,str) or not t:raise FoodError('FatSecret nevrátil prístupový token.')
  _token=t;_expiry=time.monotonic()+max(0,(expiry or 0)-60)
  return t

async def fsp_request(c,path,params):
 for attempt in range(2):
  t=await token(c)
  r=await c.get(FSP_URL+path,params={**params,'format':'json'},headers={'Authorization':'Bearer '+t})
  if r.status_code==401 and attempt==0:reset_token();continue
  return response_json(r,'FatSecret')

async def search_fsp(query):
 async with httpx.AsyncClient(timeout=20,follow_redirects=False) as c:
  j=await fsp_request(c,'foods/search/v1',{'search_expression':query,'max_results':20,'page_number':0})
 foods=j.get('foods') or {}
 if not isinstance(foods,dict):raise FoodError('FatSecret: neočakávaná štruktúra výsledkov.')
 return [{'id':str(f.get('food_id','')),'name':f.get('food_name',''),'brand':f.get('brand_name'),'type':f.get('food_type'),'description':f.get('food_description')} for f in objects(foods.get('food')) if f.get('food_id')]

async def get_fsp(food_id):
 async with httpx.AsyncClient(timeout=20,follow_redirects=False) as c:
  j=await fsp_request(c,'food/v1',{'food_id':food_id})
 f=j.get('food') or {}; servings=objects((f.get('servings') or {}).get('serving'))
 candidates=[s for s in servings if s.get('metric_serving_unit')=='g' and (num(s.get('metric_serving_amount')) or 0)>0]
 if not candidates:raise FoodError('FatSecret neuvádza porciu v gramoch. Prepočet na 100 g nie je možný.')
 s=min(candidates,key=lambda x:abs(num(x['metric_serving_amount'])-100));g=num(s['metric_serving_amount'])
 n={k:round(v*100/g,3) if (v:=num(s.get(field))) is not None else None for k,field in NUTRIENTS.items()}
 # US total carbohydrate includes fiber; display separately without silently guessing available carbs.
 return {'source':'FatSecret','id':str(food_id),'name':f.get('food_name',''),'brand':f.get('brand_name'),'image':None,'basis':'100g','nutrients':n,'carbs_basis':'total','serving_description':s.get('serving_description'),'source_grams':g,'source_url':f.get('food_url')}

async def get_off(code):
 fields='code,product_name,product_name_sk,brands,nutriments,nutrition_data_per,image_front_small_url,image_front_url,quantity'
 ua='DIANEO-Mobile/0.1.0 (local development; '+os.getenv('OFF_CONTACT','https://world.openfoodfacts.org/')+')'
 async with httpx.AsyncClient(timeout=20,follow_redirects=False) as c:
  r=await c.get(OFF_URL+code+'.json',params={'fields':fields},headers={'User-Agent':ua})
  if r.status_code==404:raise FoodError('OFF: výrobok sa nenašiel.')
  j=response_json(r,'Open Food Facts')
 if j.get('status')!=1 or not isinstance(j.get('product'),dict):raise FoodError('OFF: výrobok sa nenašiel.')
 f=j['product']; data=f.get('nutriments') or {};n={k:num(data.get(field)) for k,field in OFF_KEYS.items()}
 # OFF _100g can also mean per 100 ml for liquids. Use label basis, do not assume weight when unknown.
 basis='100ml' if f.get('nutrition_data_per')=='100ml' else '100g_or_ml' if not f.get('nutrition_data_per') or f.get('nutrition_data_per')=='serving' else '100g_or_ml'
 return {'source':'Open Food Facts','id':code,'name':f.get('product_name_sk') or f.get('product_name') or 'Bez názvu','brand':f.get('brands'),'image':image_url(f.get('image_front_small_url') or f.get('image_front_url')),'basis':basis,'nutrients':n,'carbs_basis':'label','source_url':'https://world.openfoodfacts.org/product/'+code,'quantity':f.get('quantity')}
