"""Ochrana registrácie a prihlásenia proti botom: Turnstile (po zadaní kľúča), pasca na boty, minimálny čas, spomalenie po neúspechoch."""
import pathlib
W = pathlib.Path(__file__).resolve().parent.parent / "web"
p = W / "app.js"; s = p.read_text()

def rep(old, new, count=1):
    global s
    assert s.count(old) == count, (s.count(old), old[:70])
    s = s.replace(old, new)

rep('const GOOGLE=false', '''const GOOGLE=false,TURNSTILE_SITEKEY="";
const formOpened={};let captchaReady=null,loginFails=0,loginLockUntil=0;
function loadCaptcha(){if(!TURNSTILE_SITEKEY)return Promise.resolve(false);if(captchaReady)return captchaReady;captchaReady=new Promise(res=>{const sc=document.createElement("script");sc.src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";sc.async=true;sc.onload=()=>res(true);sc.onerror=()=>res(false);document.head.append(sc)});return captchaReady}
async function mountCaptcha(id){formOpened[id]=Date.now();if(!TURNSTILE_SITEKEY)return;const box=$("#"+id+" .captcha");if(!box||box.dataset.wid)return;if(!(await loadCaptcha())||!window.turnstile)return;box.dataset.wid=window.turnstile.render(box,{sitekey:TURNSTILE_SITEKEY,theme:"dark",language:"sk"})}
function captchaToken(id){if(!TURNSTILE_SITEKEY)return null;const box=$("#"+id+" .captcha");const t=box?.dataset.wid&&window.turnstile?window.turnstile.getResponse(box.dataset.wid):"";if(!t)throw Error("Potvrď, že nie si robot.");return t}
function resetCaptcha(id){const box=$("#"+id+" .captcha");if(box?.dataset.wid&&window.turnstile)try{window.turnstile.reset(box.dataset.wid)}catch{}}
function botCheck(f,id){if(String(new FormData(f).get("website")||"").trim())return "Požiadavku sa nepodarilo spracovať.";if(Date.now()-(formOpened[id]||0)<2500)return "Vyplnenie bolo príliš rýchle. Skús to znova o chvíľu.";return ""}''')

# zobrazenie formulárov: zapamätať čas otvorenia a vykresliť captchu
rep('$("#login").hidden=false;document.title="GLYMEQ · Prihlásenie";', '$("#login").hidden=false;mountCaptcha("loginForm");document.title="GLYMEQ · Prihlásenie";')
rep('$("#signup").hidden=false;document.title="GLYMEQ · Vytvoriť účet";', '$("#signup").hidden=false;mountCaptcha("signupForm");document.title="GLYMEQ · Vytvoriť účet";')

# prihlásenie heslom
rep('btn.disabled=true;status.textContent="Prihlasujem…";try{const d=new FormData(f);const x=await raw("/auth/v1/token?grant_type=password",{method:"POST",body:JSON.stringify({email:String(d.get("email")).trim(),password:d.get("password")})});',
    'const wait=Math.ceil((loginLockUntil-Date.now())/1000);if(wait>0){status.textContent="Príliš veľa neúspešných pokusov. Skús znova o "+wait+" s.";return}const bot=botCheck(f,"loginForm");if(bot){status.textContent=bot;return}let token=null;try{token=captchaToken("loginForm")}catch(err){status.textContent=err.message;return}btn.disabled=true;status.textContent="Prihlasujem…";try{const d=new FormData(f);const x=await raw("/auth/v1/token?grant_type=password",{method:"POST",body:JSON.stringify({email:String(d.get("email")).trim(),password:d.get("password"),...(token?{gotrue_meta_security:{captcha_token:token}}:{})})});loginFails=0;')
rep('status.textContent=e.message==="Tento účet ešte nie je schválený na testovanie."?e.message:"Prihlásenie alebo načítanie údajov zlyhalo. Over prihlasovacie údaje a prístup."}finally{btn.disabled=false}',
    'resetCaptcha("loginForm");if(e.message!=="Tento účet ešte nie je schválený na testovanie."){loginFails++;if(loginFails>=5)loginLockUntil=Date.now()+Math.min(300,30*2**(loginFails-5))*1000}status.textContent=e.message==="Tento účet ešte nie je schválený na testovanie."?e.message:e.status===429?"Príliš veľa pokusov. Skús neskôr.":"Prihlásenie alebo načítanie údajov zlyhalo. Over prihlasovacie údaje a prístup."}finally{btn.disabled=false}')

# registrácia
rep('if(d.get("terms")!=="on"||d.get("health_data")!=="on"){status.textContent="Na vytvorenie účtu potrebujeme oba súhlasy.";return}btn.disabled=true;',
    'if(d.get("terms")!=="on"||d.get("health_data")!=="on"){status.textContent="Na vytvorenie účtu potrebujeme oba súhlasy.";return}const bot=botCheck(f,"signupForm");if(bot){status.textContent=bot;return}let token=null;try{token=captchaToken("signupForm")}catch(err){status.textContent=err.message;return}btn.disabled=true;')
rep('at:new Date().toISOString()}}})});', 'at:new Date().toISOString()}},...(token?{gotrue_meta_security:{captcha_token:token}}:{})})});')
rep('status.textContent=err.status===429?"Príliš veľa pokusov. Skús neskôr.":"Účet sa nepodarilo vytvoriť. Skontroluj údaje alebo kontaktuj správcu testovania."}finally{btn.disabled=false}',
    'resetCaptcha("signupForm");status.textContent=err.status===429?"Príliš veľa pokusov. Skús neskôr.":"Účet sa nepodarilo vytvoriť. Skontroluj údaje alebo kontaktuj správcu testovania."}finally{btn.disabled=false}')
p.write_text(s)

h = W / "index.html"; t = h.read_text()
def hrep(old, new):
    global t
    assert t.count(old) == 1, old[:60]
    t = t.replace(old, new)
trap = '<label class="hp" aria-hidden="true">Web<input type="text" name="website" tabindex="-1" autocomplete="off"></label><div class="captcha"></div>'
hrep('<label class="chk remember">', trap + '<label class="chk remember">')
hrep('<label class="chk"><input type="checkbox" name="terms" required>', trap + '<label class="chk"><input type="checkbox" name="terms" required>')
hrep("script-src 'self';", "script-src 'self' https://challenges.cloudflare.com; frame-src https://challenges.cloudflare.com;")
t = t.replace('app.js?v=0.1.6', 'app.js?v=0.1.7').replace('style.css?v=0.1.6', 'style.css?v=0.1.7')
h.write_text(t)
print("ok")
